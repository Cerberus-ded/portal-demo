<?php
// Серверная часть сайта: вход в админку, правки салона, заявки покупателей. Нужен только PHP 7.4 и новее, базы данных нет.
//
// Всё хранится файлами в папке portal-data РЯДОМ с папкой сайта, а не внутри неё: из интернета она не видна,
// и новая сборка сайта её не стирает.
//   users.json      кто входит (вместо паролей хеши)
//   content.json    правки салона: акции, фотоотчёты, контакты, скрытые коллекции, приём заявок
//   history/        прежние версии content.json, последние 30
//   orders/         заявки, каждая своим файлом; через год удаляются сами, как обещает политика обработки данных
//   foto/           фото, загруженные в админке
//   sessions/, throttle/   кто вошёл и счётчики попыток
// Для посетителей правки и фото выкладываются копией в папку salon/ на сайте. Стёрли её вместе со старой сборкой:
// страница попросит ?do=site, и копия появится снова.
declare(strict_types=1);

ini_set('display_errors', '0');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex, nofollow');

const DAY = 86400;
const KEEP_ORDERS = 365 * DAY;
const KEEP_SESSION = 30 * DAY;
const STATUS = ['new', 'talk', 'work', 'closed'];
const PARTS = ['promos', 'reports', 'hiddenReports', 'contacts', 'hidden', 'orders'];
const COOKIE = 'portal_admin';

define('SITE', dirname(__DIR__));
define('DATA', data_dir());

function data_dir(): string
{
    $own = getenv('PORTAL_DATA');
    if ($own) return rtrim($own, '/');
    // сайт может лежать в подпапке домена: данные всё равно выше корня домена
    $root = realpath($_SERVER['DOCUMENT_ROOT'] ?? '') ?: SITE;
    $site = realpath(SITE) ?: SITE;
    return dirname(strpos($site . '/', $root . '/') === 0 ? $root : $site) . '/portal-data';
}

// ---- ответ ----
function out($v): void
{
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(int $code, string $why): void
{
    http_response_code($code);
    out(['error' => $why]);
}
set_exception_handler(function (Throwable $e): void {
    error_log('portal: ' . $e->getMessage() . ' ' . $e->getFile() . ':' . $e->getLine());
    fail(500, 'На сервере что-то сломалось. Попробуйте ещё раз.');
});

// ---- файлы ----
function read(string $path, $empty)
{
    $s = is_file($path) ? file_get_contents($path) : false;
    $v = $s === false ? null : json_decode($s, true);
    return $v === null ? $empty : $v;
}
/** пишем рядом и переименовываем: оборвётся на полпути, старый файл останется целым */
function put(string $path, $v, int $mode = 0600): void
{
    folder(dirname($path), $mode === 0600 ? 0700 : 0755);
    $tmp = $path . '.' . bin2hex(random_bytes(4)) . '.tmp';
    $s = json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    if ($s === false || file_put_contents($tmp, $s) !== strlen($s)) {
        @unlink($tmp);
        throw new RuntimeException('не записался ' . $path);
    }
    chmod($tmp, $mode);
    if (!rename($tmp, $path)) throw new RuntimeException('не переименовался ' . $tmp);
}
function folder(string $dir, int $mode = 0700): void
{
    if (!is_dir($dir) && !@mkdir($dir, $mode, true) && !is_dir($dir)) throw new RuntimeException('не создалась папка ' . $dir);
}
/** две записи одновременно идут по очереди */
function locked(callable $fn)
{
    folder(DATA);
    $f = fopen(DATA . '/lock', 'c');
    if (!$f || !flock($f, LOCK_EX)) throw new RuntimeException('нет замка');
    try {
        return $fn();
    } finally {
        flock($f, LOCK_UN);
        fclose($f);
    }
}

// ---- что прислали ----
function body(): array
{
    static $b = null;
    if ($b === null) {
        $s = file_get_contents('php://input', false, null, 0, 1000001);
        if (strlen((string) $s) > 1000000) fail(413, 'Слишком много данных за один раз.');
        $b = json_decode((string) $s, true);
        if (!is_array($b)) fail(400, 'Запрос не прочитался.');
    }
    return $b;
}
/** строка без управляющих знаков, не длиннее $max; переводы строк остаются только с $lines */
function text($v, int $max, bool $lines = false): string
{
    if (!is_string($v) || !mb_check_encoding($v, 'UTF-8')) return '';
    $v = str_replace(["\r\n", "\r"], "\n", $v);
    $v = preg_replace($lines ? '/[^\P{C}\n]+/u' : '/[\p{C}\s]+/u', $lines ? '' : ' ', $v);
    return mb_substr(trim((string) $v), 0, $max);
}
function digits(string $v): string
{
    $d = (string) preg_replace('/\D/', '', $v);
    if (strlen($d) === 11 && $d[0] === '8') $d = '7' . substr($d, 1);
    return strlen($d) === 10 ? '7' . $d : $d;
}
function rows($v, int $max, string $what): array
{
    if (!is_array($v)) fail(400, 'Не прочиталось: ' . $what . '.');
    if (count($v) > $max) fail(400, 'Слишком длинный список: ' . $what . ', не больше ' . $max . '.');
    return array_values(array_filter($v, 'is_array'));
}
function ident($v): string
{
    if (!is_string($v) || !preg_match('/^[a-z0-9-]{1,40}$/', $v)) fail(400, 'Неверный номер записи.');
    return $v;
}

// ---- кто вошёл ----
function users(): array
{
    return read(DATA . '/users.json', []);
}
function session_file(string $token): string
{
    return DATA . '/sessions/' . hash('sha256', $token) . '.json';
}
function me(): ?array
{
    $t = $_COOKIE[COOKIE] ?? '';
    if (!is_string($t) || !preg_match('/^[a-f0-9]{64}$/', $t)) return null;
    $s = read(session_file($t), null);
    if (!$s || $s['till'] < time()) return null;
    $u = users()[$s['login']] ?? null;
    return $u ? ['login' => (string) $s['login'], 'name' => $u['name']] : null;
}
function need(): array
{
    $u = me();
    if (!$u) fail(401, 'Войдите в админку ещё раз.');
    return $u;
}
function cookie(string $value, int $till): void
{
    $https = (($_SERVER['HTTPS'] ?? '') && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    // cookie видит только папка api: страницам и скриптам сайта она не нужна
    $path = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php')), '/') . '/';
    setcookie(COOKIE, $value, ['expires' => $till, 'path' => $path, 'secure' => $https, 'httponly' => true, 'samesite' => 'Strict']);
}
function enter(string $login): void
{
    $t = bin2hex(random_bytes(32));
    put(session_file($t), ['login' => $login, 'till' => time() + KEEP_SESSION]);
    cookie($t, time() + KEEP_SESSION);
    foreach (glob(DATA . '/sessions/*.json') ?: [] as $f) if (filemtime($f) < time() - KEEP_SESSION) @unlink($f);
    foreach (glob(DATA . '/throttle/*.json') ?: [] as $f) if (filemtime($f) < time() - DAY) @unlink($f);
}
/** закрыть входы человека на всех устройствах, кроме этого */
function kick(string $login): void
{
    $own = is_string($_COOKIE[COOKIE] ?? null) ? session_file($_COOKIE[COOKIE]) : '';
    foreach (glob(DATA . '/sessions/*.json') ?: [] as $f) if ($f !== $own && (read($f, [])['login'] ?? null) === $login) @unlink($f);
}
/** не больше $max раз за $secs секунд с одного адреса */
function slow(string $kind, int $max, int $secs): void
{
    $ok = locked(function () use ($kind, $max, $secs): bool {
        $f = DATA . '/throttle/' . $kind . '-' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '') . '.json';
        $was = array_values(array_filter(read($f, []), function ($t) use ($secs) { return $t > time() - $secs; }));
        if (count($was) >= $max) return false;
        $was[] = time();
        put($f, $was);
        return true;
    });
    if (!$ok) fail(429, 'Слишком много попыток. Подождите ' . max(1, intdiv($secs, 60)) . ' минут и попробуйте снова.');
}
function forgive(string $kind): void
{
    @unlink(DATA . '/throttle/' . $kind . '-' . hash('sha256', $_SERVER['REMOTE_ADDR'] ?? '') . '.json');
}
function person(array $b): array
{
    $login = mb_strtolower(text($b['login'] ?? '', 40));
    if (!preg_match('/^[a-z0-9][a-z0-9._@-]{2,39}$/', $login)) fail(400, 'Логин: от 3 знаков, латинские буквы и цифры.');
    $name = text($b['name'] ?? '', 40);
    if ($name === '') fail(400, 'Напишите имя: им подписываются правки.');
    $pass = is_string($b['password'] ?? null) ? $b['password'] : '';
    if (mb_strlen($pass) < 10) fail(400, 'Пароль должен быть не короче 10 знаков.');
    // bcrypt читает только первые 72 байта
    if (strlen($pass) > 72) fail(400, 'Пароль слишком длинный.');
    return [$login, ['name' => $name, 'hash' => password_hash($pass, PASSWORD_DEFAULT)]];
}

// ---- правки салона ----
function content(): array
{
    return read(DATA . '/content.json', []);
}
/** раздел, бренд, коллекция или модель в акции. Из этого главная строит ссылку и фото, поэтому адреса проверяем строго */
function good(array $g): array
{
    $r = [];
    foreach (['brand' => 60, 'name' => 120, 'code' => 80, 'v' => 80, 'model' => 160] as $k => $max) $r[$k] = text($g[$k] ?? '', $max);
    foreach (['s' => '/^[a-z]{1,30}$/D', 'slug' => '/^[a-z0-9-]{1,120}$/D', 'pic' => '#^foto(/[a-z0-9_][a-z0-9_.-]*)+\.webp$#iD'] as $k => $re) {
        $x = $g[$k] ?? '';
        if ($x !== '' && (!is_string($x) || !preg_match($re, $x))) fail(400, 'Не прочитался товар акции «' . ($r['model'] ?: $r['name'] ?: $r['brand']) . '». Уберите его и добавьте снова.');
        $r[$k] = $x;
    }
    if ($r['s'] === '' || ($r['code'] === '') !== ($r['slug'] === '')) fail(400, 'Не прочитался товар акции. Уберите его и добавьте снова.');
    return array_filter($r, 'strlen');
}
function clean(string $part, $v): array
{
    switch ($part) {
        case 'promos':
            return array_map(function (array $p): array {
                $title = text($p['title'] ?? '', 120);
                if ($title === '') fail(400, 'У акции нет названия.');
                $until = $p['until'] ?? '';
                if (!is_string($until)) $until = '';
                if ($until !== '') {
                    $d = DateTime::createFromFormat('!Y-m-d', $until);
                    if (!$d || $d->format('Y-m-d') !== $until) fail(400, 'Не прочиталась дата акции «' . $title . '».');
                }
                return ['id' => ident($p['id'] ?? null), 'title' => $title, 'until' => $until, 'terms' => text($p['terms'] ?? '', 500, true),
                    'goods' => array_map('good', rows($p['goods'] ?? [], 60, 'что участвует в акции «' . $title . '»'))];
            }, rows($v, 30, 'акции'));
        case 'reports':
            return array_map(function (array $r): array {
                $photos = array_map(function (array $p): array {
                    foreach (['s', 'l'] as $k) {
                        if (!is_string($p[$k] ?? null) || !preg_match('#^salon/foto/([a-f0-9]{16}-(480|1280)\.(jpg|png|webp))$#', $p[$k], $m) || !is_file(DATA . '/foto/' . $m[1]))
                            fail(400, 'Фото не нашлось на сервере, загрузите его ещё раз.');
                    }
                    return ['s' => $p['s'], 'l' => $p['l'], 'w' => max(1, (int) ($p['w'] ?? 1)), 'h' => max(1, (int) ($p['h'] ?? 1))];
                }, rows($r['photos'] ?? null, 20, 'фото объекта'));
                if (!$photos) fail(400, 'У объекта нет ни одного фото.');
                return ['id' => ident($r['id'] ?? null), 'photos' => $photos];
            }, rows($v, 500, 'фотоотчёты'));
        case 'hiddenReports':
            if (!is_array($v) || count($v) > 1000) fail(400, 'Не прочитался список скрытых объектов.');
            return array_values(array_unique(array_map('ident', $v)));
        case 'hidden':
            return array_map(function (array $x): array {
                $r = ['s' => text($x['s'] ?? '', 30), 'code' => text($x['code'] ?? '', 80), 'brand' => text($x['brand'] ?? '', 60), 'name' => text($x['name'] ?? '', 120)];
                if ($r['code'] === '') fail(400, 'У скрытой коллекции нет кода.');
                return $r;
            }, rows($v, 2000, 'скрытые коллекции'));
        case 'contacts':
            if (!is_array($v)) fail(400, 'Контакты не прочитались.');
            $phone = digits(is_string($v['phone'] ?? null) ? $v['phone'] : '');
            if (!preg_match('/^7\d{10}$/', $phone)) fail(400, 'Телефон нужен целиком, например +7 (996) 220-36-22.');
            $max = text($v['max'] ?? '', 200);
            if ($max !== '' && !preg_match('#^https://([a-z0-9-]+\.)?max\.ru/[^\s"<>]+$#i', $max)) fail(400, 'Ссылка на Макс начинается с https://max.ru/');
            $r = ['phone' => $phone, 'max' => $max, 'note' => text($v['note'] ?? '', 160)];
            foreach (['week' => 'будни', 'sat' => 'суббота', 'sun' => 'воскресенье'] as $k => $name) {
                $h = $v[$k] ?? null;
                if ($h !== null) {
                    $ok = is_array($h) && count($h) === 2 && isset($h[0], $h[1]) && is_string($h[0]) && is_string($h[1])
                        && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $h[0]) && preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $h[1]) && $h[0] < $h[1];
                    if (!$ok) fail(400, 'Проверьте часы работы: ' . $name . '.');
                    $h = [$h[0], $h[1]];
                }
                $r[$k] = $h;
            }
            return $r;
        case 'orders':
            if (!is_array($v)) fail(400, 'Настройки заявок не прочитались.');
            $mail = [];
            foreach (is_array($v['mail'] ?? null) ? $v['mail'] : [] as $m) {
                $m = text($m, 120);
                if ($m === '') continue;
                if (!filter_var($m, FILTER_VALIDATE_EMAIL)) fail(400, 'Проверьте адрес почты: ' . $m);
                $mail[] = $m;
            }
            if (count($mail) > 5) fail(400, 'Не больше пяти адресов.');
            if (!empty($v['on']) && !$mail) fail(400, 'Сначала укажите почту, на которую приходят заявки.');
            // адрес сайта для писем запоминаем от вошедшего человека, а не из запроса покупателя
            return ['on' => !empty($v['on']), 'mail' => $mail, 'host' => host()];
    }
    fail(400, 'Неизвестный раздел админки.');
    return [];
}
function host(): string
{
    $h = strtolower((string) ($_SERVER['HTTP_HOST'] ?? ''));
    return preg_match('/^[a-z0-9.-]+(:\d+)?$/', $h) ? $h : 'localhost';
}
/** то, что видят посетители: без почты и без имён тех, кто правил */
function shown(): array
{
    $c = content();
    $r = ['v' => 1, 'orders' => !empty($c['orders']['on'])];
    foreach (['promos', 'reports', 'hiddenReports', 'contacts'] as $k) if (isset($c[$k])) $r[$k] = $c[$k];
    $r['hidden'] = array_map(function (array $x): array { return ['s' => $x['s'], 'code' => $x['code']]; }, $c['hidden'] ?? []);
    return $r;
}
function publish(): void
{
    $dir = SITE . '/salon';
    folder($dir . '/foto', 0755);
    $live = [];
    foreach (content()['reports'] ?? [] as $r) foreach ($r['photos'] as $p) foreach (['s', 'l'] as $k) $live[basename($p[$k])] = true;
    foreach (array_keys($live) as $f) if (!is_file("$dir/foto/$f") && is_file(DATA . "/foto/$f")) {
        copy(DATA . "/foto/$f", "$dir/foto/$f");
        chmod("$dir/foto/$f", 0644);
    }
    // загруженное, но так и не сохранённое в объекте держим сутки: вдруг форму ещё заполняют
    foreach ([DATA . '/foto', "$dir/foto"] as $d) foreach (glob("$d/*") ?: [] as $f)
        if (!isset($live[basename($f)]) && filemtime($f) < time() - DAY) @unlink($f);
    put("$dir/site.json", shown(), 0644);
}

// ---- заявки ----
function order_file(string $id): string
{
    if (!preg_match('/^\d{4}-[A-Z0-9]{4}$/', $id)) fail(400, 'Неверный номер заявки.');
    return DATA . '/orders/' . $id . '.json';
}
function orders(): array
{
    $list = [];
    foreach (glob(DATA . '/orders/*.json') ?: [] as $f) {
        $o = read($f, null);
        if (!$o) continue;
        if (strtotime($o['at']) < time() - KEEP_ORDERS) @unlink($f);
        else $list[] = $o;
    }
    usort($list, function (array $a, array $b): int { return strcmp($b['at'], $a['at']); });
    return $list;
}
function line_text(array $l): string
{
    $name = $l['coll'] !== '' && mb_strpos($l['variant'], $l['coll']) === 0 ? $l['variant'] : $l['coll'] . ', ' . $l['variant'];
    return $l['brand'] . ', ' . $name . ($l['finish'] !== '' ? ', ' . $l['finish'] : '')
        . ($l['qty'] ? ', ' . str_replace('.', ',', (string) $l['qty']) . ' ' . $l['unit'] : '')
        . ($l['qty'] && $l['calc'] ? ' (' . $l['calc'] . ')' : '');
}
function letter(string $subject, string $body): bool
{
    $o = content()['orders'] ?? [];
    if (empty($o['mail'])) return false;
    $domain = preg_replace('/^www\.|:\d+$/', '', $o['host'] ?? 'localhost');
    $from = 'zayavki@' . $domain;
    $head = ['From' => '=?UTF-8?B?' . base64_encode('Сайт салона «Портал»') . '?= <' . $from . '>', 'MIME-Version' => '1.0',
        'Content-Type' => 'text/plain; charset=UTF-8', 'Content-Transfer-Encoding' => 'base64'];
    $subject = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $body = chunk_split(base64_encode($body));
    $ok = true;
    foreach ($o['mail'] as $to) $ok = (@mail($to, $subject, $body, $head, '-f' . $from) || @mail($to, $subject, $body, $head)) && $ok;
    return $ok;
}
function admin_url(): string
{
    $h = content()['orders']['host'] ?? 'localhost';
    $base = rtrim(str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/api/index.php', 2)), '/');
    return (strpos($h, ':') ? 'http' : 'https') . '://' . $h . $base . '/admin/';
}

// ---- что просят ----
$do = is_string($_GET['do'] ?? null) ? $_GET['do'] : '';
$post = ($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'POST';
// своя страница добавляет этот заголовок, чужой сайт поставить его не может: запрос из чужой формы не пройдёт
if ($post && ($_SERVER['HTTP_X_PORTAL'] ?? '') !== '1') fail(403, 'Запрос не со страницы сайта.');

switch (($post ? 'POST ' : 'GET ') . $do) {
    // ---- для посетителей ----
    case 'GET site':
        if (!is_file(SITE . '/salon/site.json')) locked('publish');
        out(shown());

    case 'POST order':
        if (empty(content()['orders']['on'])) fail(409, 'Приём заявок на сайте выключен.');
        $b = body();
        $name = text($b['name'] ?? '', 80);
        $phone = digits(text($b['phone'] ?? '', 40));
        if (mb_strlen($name) < 2) fail(400, 'Напишите, как к вам обращаться.');
        if (!preg_match('/^\d{11,15}$/', $phone)) fail(400, 'Нужен номер телефона целиком.');
        $consent = is_array($b['consent'] ?? null) ? $b['consent'] : [];
        if (($consent['given'] ?? null) !== true) fail(400, 'Без согласия на обработку данных заявку принять нельзя.');
        $lines = array_map(function (array $l): array {
            $r = [];
            foreach (['s' => 30, 'brand' => 60, 'coll' => 120, 'code' => 80, 'slug' => 80, 'variant' => 160, 'vcode' => 80, 'finish' => 80, 'unit' => 12, 'calc' => 300] as $k => $max)
                $r[$k] = text($l[$k] ?? '', $max);
            $q = $l['qty'] ?? null;
            $r['qty'] = (is_int($q) || is_float($q)) && $q > 0 && $q < 1000000 ? $q : null;
            return $r;
        }, rows($b['lines'] ?? null, 200, 'позиции заявки'));
        if (!$lines) fail(400, 'В заявке нет ни одной позиции.');
        slow('order', 20, 3600);
        $o = ['id' => is_string($b['id'] ?? null) ? $b['id'] : '', 'at' => gmdate('Y-m-d\TH:i:s\Z'), 'lines' => $lines, 'name' => $name,
            'phone' => preg_match('/^7(\d{3})(\d{3})(\d{2})(\d{2})$/', $phone, $m) ? "+7 ($m[1]) $m[2]-$m[3]-$m[4]" : '+' . $phone,
            'via' => ($b['via'] ?? '') === 'max' ? 'max' : 'call', 'comment' => text($b['comment'] ?? '', 2000, true),
            'consent' => ['given' => true, 'v' => text($consent['v'] ?? '', 40), 'at' => gmdate('Y-m-d\TH:i:s\Z')], 'status' => 'new'];
        // заявка сначала ложится на диск, письмо потом: не ушло письмо, заявка всё равно в админке
        locked(function () use (&$o): void {
            while (!preg_match('/^\d{4}-[A-Z0-9]{4}$/', $o['id']) || is_file(order_file($o['id'])))
                $o['id'] = date('dm') . '-' . strtoupper(substr(bin2hex(random_bytes(2)), 0, 4));
            put(order_file($o['id']), $o);
        });
        $at = (new DateTime('now', new DateTimeZone('Europe/Ulyanovsk')))->format('d.m.Y H:i');
        $sent = letter('Заявка № ' . $o['id'] . ' с сайта', implode("\n", array_merge(
            ['Заявка № ' . $o['id'] . ', ' . $at, ''], array_map('line_text', $lines),
            ['', 'Имя: ' . $o['name'], 'Телефон: ' . $o['phone'], 'Связаться: ' . ($o['via'] === 'max' ? 'написать в MAX' : 'позвонить')],
            $o['comment'] !== '' ? ['Комментарий: ' . $o['comment']] : [], ['', 'Все заявки: ' . admin_url()])));
        if (!$sent) locked(function () use ($o): void {
            $f = order_file($o['id']);
            $now = read($f, null);
            if ($now) put($f, ['mail' => false] + $now);
        });
        out(['ok' => true, 'id' => $o['id']]);

    // ---- вход ----
    case 'GET state':
        $setup = !users();
        if ($setup) {
            folder(DATA);
            if (!is_file(DATA . '/.htaccess')) file_put_contents(DATA . '/.htaccess', "Require all denied\n");
            if (!is_file(DATA . '/kod.txt')) {
                file_put_contents(DATA . '/kod.txt', strtoupper(bin2hex(random_bytes(5))) . "\n");
                chmod(DATA . '/kod.txt', 0600);
            }
        }
        out(['setup' => $setup, 'user' => me()]);

    case 'POST setup':
        // первый вход: код лежит в файле на хостинге, прочитать его может только хозяин хостинга
        slow('login', 10, 900);
        $b = body();
        $login = locked(function () use ($b): string {
            if (users()) fail(409, 'Админка уже настроена, войдите по логину и паролю.');
            $code = trim((string) @file_get_contents(DATA . '/kod.txt'));
            if ($code === '' || !hash_equals($code, strtoupper(text($b['code'] ?? '', 40)))) fail(403, 'Код не подошёл. Он в файле portal-data/kod.txt на хостинге.');
            [$login, $u] = person($b);
            put(DATA . '/users.json', [$login => $u]);
            @unlink(DATA . '/kod.txt');
            return $login;
        });
        forgive('login');
        enter($login);
        out(['user' => ['login' => $login, 'name' => users()[$login]['name']]]);

    case 'POST login':
        slow('login', 10, 900);
        $b = body();
        $login = mb_strtolower(text($b['login'] ?? '', 40));
        $u = users()[$login] ?? null;
        // нет такого логина: проверяем пустой хеш, чтобы ответ занял столько же времени
        $ok = password_verify(is_string($b['password'] ?? null) ? $b['password'] : '', $u['hash'] ?? password_hash('нет такого', PASSWORD_DEFAULT));
        if (!$u || !$ok) fail(403, 'Логин или пароль не подошли.');
        forgive('login');
        enter($login);
        out(['user' => ['login' => $login, 'name' => $u['name']]]);

    case 'POST logout':
        if (me()) @unlink(session_file($_COOKIE[COOKIE]));
        cookie('', 1);
        out(['ok' => true]);

    // ---- админка ----
    case 'GET content':
        need();
        out(['content' => (object) content()]);

    case 'POST save':
        $u = need();
        $b = body();
        $part = $b['part'] ?? '';
        if (!in_array($part, PARTS, true)) fail(400, 'Неизвестный раздел админки.');
        $v = clean($part, $b['value'] ?? null);
        out(['content' => (object) locked(function () use ($u, $b, $part, $v): array {
            $c = content();
            if (($c['rev'][$part] ?? 0) !== ($b['rev'] ?? 0)) fail(409, 'Этот раздел только что изменили в другом окне. Показываем свежее, повторите правку.');
            if ($c) {
                put(DATA . '/history/' . gmdate('Ymd-His') . '-' . bin2hex(random_bytes(2)) . '.json', $c);
                foreach (array_slice(array_reverse(glob(DATA . '/history/*.json') ?: []), 30) as $f) @unlink($f);
            }
            $c[$part] = $v;
            $c['rev'][$part] = ($c['rev'][$part] ?? 0) + 1;
            $c['last'][$part] = ['by' => $u['name'], 'at' => gmdate('Y-m-d\TH:i:s\Z')];
            put(DATA . '/content.json', $c);
            publish();
            return $c;
        })]);

    case 'POST photo':
        need();
        $id = bin2hex(random_bytes(8));
        $done = [];
        foreach (['s' => 480, 'l' => 1280] as $k => $w) {
            $f = $_FILES[$k] ?? null;
            if (!$f || !is_string($f['tmp_name']) || $f['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) fail(400, 'Фото не дошло целиком, попробуйте ещё раз.');
            $i = $f['size'] <= 5000000 ? @getimagesize($f['tmp_name']) : false;
            $ext = $i ? [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$i[2]] ?? null : null;
            if (!$ext || $i[0] > 3000 || $i[1] > 3000) fail(400, 'Это не фото или оно слишком большое.');
            $done[$k] = [$f['tmp_name'], "$id-$w.$ext", $i];
        }
        foreach ([DATA . '/foto' => 0700, SITE . '/salon/foto' => 0755] as $dir => $mode) folder($dir, $mode);
        foreach ($done as [$tmp, $name]) {
            if (!move_uploaded_file($tmp, DATA . '/foto/' . $name) || !copy(DATA . '/foto/' . $name, SITE . '/salon/foto/' . $name)) throw new RuntimeException('фото не записалось');
            chmod(SITE . '/salon/foto/' . $name, 0644);
        }
        out(['photo' => ['s' => 'salon/foto/' . $done['s'][1], 'l' => 'salon/foto/' . $done['l'][1], 'w' => $done['l'][2][0], 'h' => $done['l'][2][1]]]);

    case 'GET orders':
        need();
        out(['orders' => orders()]);

    case 'POST mark':
        $u = need();
        $b = body();
        if (!in_array($b['status'] ?? null, STATUS, true)) fail(400, 'Неизвестный статус.');
        locked(function () use ($u, $b): void {
            $f = order_file((string) ($b['id'] ?? ''));
            $o = read($f, null);
            if (!$o) fail(404, 'Этой заявки уже нет.');
            $o['status'] = $b['status'];
            $o['by'] = $u['name'];
            put($f, $o);
        });
        out(['orders' => orders()]);

    case 'POST drop':
        need();
        @unlink(order_file((string) (body()['id'] ?? '')));
        out(['orders' => orders()]);

    case 'POST mailtest':
        need();
        slow('mailtest', 10, 3600);
        if (!letter('Проверка почты сайта', "Это проверочное письмо из админки сайта «Портал».\nЕсли вы его читаете, заявки будут приходить сюда же.\n\n" . admin_url()))
            fail(502, 'Хостинг не принял письмо. Проверьте, что почта для домена включена в панели хостинга.');
        out(['ok' => true]);

    // ---- кто входит ----
    case 'GET people':
        need();
        $list = [];
        foreach (users() as $login => $u) $list[] = ['login' => (string) $login, 'name' => $u['name']];
        out(['people' => $list]);

    case 'POST person':
    case 'POST personoff':
        $u = need();
        slow('login', 10, 900);
        $b = body();
        if (!password_verify(is_string($b['mine'] ?? null) ? $b['mine'] : '', users()[$u['login']]['hash'])) fail(403, 'Ваш нынешний пароль не подошёл.');
        forgive('login');
        $login = $do === 'person' ? null : mb_strtolower(text($b['login'] ?? '', 40));
        if ($login === $u['login']) fail(400, 'Свой вход удалить нельзя.');
        locked(function () use ($b, &$login): void {
            $all = users();
            if ($login === null) {
                [$login, $new] = person($b);
                $all[$login] = $new;
                if (count($all) > 10) fail(400, 'Не больше десяти входов.');
            } else unset($all[$login]);
            put(DATA . '/users.json', $all);
        });
        kick($login);
        $list = [];
        foreach (users() as $l => $x) $list[] = ['login' => (string) $l, 'name' => $x['name']];
        out(['people' => $list]);
}
fail(404, 'Нет такого действия.');
