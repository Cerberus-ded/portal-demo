# -*- coding: utf-8 -*-
# python -I dveri_mira.py <project dir> [--manifest <out.json>]
# The salon's supplier «Двери мира» (https://dveri-mira.com/, 07.12.2026): entrance doors Kova and TRX, interior doors ADEMA.
# web/<kova|trx|adema>/site.json is what the site shows, gathered in the browser (the site is closed to the cloud):
#   [{url, name, title, specs: [[k, v]], photo}]  photo: the first picture of the door's page, the door outside and inside
#   side by side on a transparent background (1500x1500 PNG) for the entrance doors, the leaf on white (694x1500 JPG) for ADEMA.
# Writes
#   web/kova/kova.json, web/trx/trx.json  in the format of web/mastino/mastino.json (tools/build31.mjs loadEntry): a series is
#                                         a collection, a door of the site is a model; no prices (the site has none)
#   web/adema/adema.json                  the doors of the site that the catalogue (from the PDF of «Двери мира») has not got yet
#                                         are added to their collection, every collection on the site gets the leaf sizes
# --manifest: [[code, photo url, factory]] for the photos to fetch; then tools/pair_style.py (Kova, TRX) and tools/door_style.py (ADEMA)
import io, json, os, re, sys

ROOT = sys.argv[1]
W = lambda *p: os.path.join(ROOT, 'web', *p)
load = lambda p: json.load(io.open(p, encoding='utf-8'))


def save(p, d):
    # an existing file keeps its line ends and its last line (adema.json: CRLF, no newline at the end)
    old = io.open(p, 'rb').read() if os.path.exists(p) else b'\n'
    nl = '\r\n' if b'\r\n' in old else '\n'
    t = json.dumps(d, ensure_ascii=False, indent=1) + ('\n' if old.endswith(b'\n') else '')
    io.open(p, 'w', encoding='utf-8', newline=nl).write(t)


TR = dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя', 'a b v g d e e zh z i y k l m n o p r s t u f kh ts ch sh shch  y  e yu ya'.split(' ')))


def slug(s):
    s = ''.join(TR.get(ch, ch) for ch in s.lower())
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')


def cap(s):
    s = re.sub(r'\s+', ' ', s).strip(' ,')
    return s[:1].upper() + s[1:]


def finish(t):
    # «с покрытием антик медь» → «Антик медь», «с фрезерованной панелью в цвете …» → «Фрезерованная панель, …»
    t = t.replace(' | ', ', ')
    t = re.sub(r'^\s*(с покрытием|в покрытии)\s+', '', t, flags=re.I)
    t = re.sub(r'(^|\s)(с покрытием|в покрытии)\s+', r'\1', t, flags=re.I)
    t = re.sub(r'(^|\s)с фрезерованной панелью( в цвете)?\s*,?\s*', r'\1фрезерованная панель, ', t, flags=re.I)
    return cap(t)


def tail(title, name):
    # the part of the page's title after the series: «с покрытием антик медь», «в покрытии букле черный…»
    t = re.sub(r'^Входная дверь\s+', '', title)
    t = t[len(name):] if t.lower().startswith(name.lower()) else t
    return finish(t)


def merge(rows_list):
    # one table for the series: a row that differs between its doors lists every value once
    keys = []
    for rows in rows_list:
        for k, _ in rows:
            if k not in keys:
                keys.append(k)
    out = []
    for k in keys:
        vals = []
        for rows in rows_list:
            v = dict(rows).get(k)
            if v and v not in vals:
                vals.append(v)
        out.append([k, ' / '.join(vals)])
    return out


def series(f, items, group):
    # items: (series name, model title, page) in the site's order; group: kind of the series by its name
    order, by = [], {}
    for name, title, page in items:
        if name not in by:
            order.append(name)
            by[name] = []
        by[name].append((title, page))
    tag = {'kova': 'KV', 'trx': 'TX'}[f]
    out = []
    for name in order:
        ds = by[name]
        # two doors of a series with the same title differ by the finish inside
        titles = [t for t, _ in ds]
        ms = []
        for t, p in ds:
            if titles.count(t) > 1:
                inner = dict(p['specs']).get('Отделка изнутри', '').split(',')[0].strip().lower()
                t = t + ' · изнутри ' + inner
            ms.append((t, p))
        s = slug(name)
        # KV-TITUL; the doors of a series of several: TX-FAVORIT-1, -2…
        codes = [tag + '-' + s.upper()] if len(ms) == 1 else [tag + '-' + s.upper() + '-' + str(i) for i in range(1, len(ms) + 1)]
        out.append({'slug': s, 'name': name, 'url': ds[0][1]['url'] if len(ds) == 1 else '',
                    'kind': group(name, ds), 'lock': 'Механические', 'about': '',
                    'specs': merge([p['specs'] for _, p in ds]),
                    'models': [{'code': c, 'title': t, 'url': p['url'], 'photo': p['photo']} for c, (t, p) in zip(codes, ms)]})
    return out


# ---- Kova: every door of the site is a series of its own («Кова Титул»)
kova_site = load(W('kova', 'site.json'))
KOVA_ORDER = ['Титул', 'Дюна', 'Стронг', 'Норд лайт', 'Сигма', 'Веритас', 'Эмира зеркало', 'Квинта', 'Гамма', 'Такос', 'Сонет',
              'Патио', 'Катрин', 'Мерса', 'Винсент']
items = []
for p in kova_site:
    name = re.sub(r'^Кова\s+', '', p['name'])
    items.append((name, tail(p['title'], 'Кова ' + name), p))
items.sort(key=lambda x: KOVA_ORDER.index(x[0]) if x[0] in KOVA_ORDER else 99)
kova = series('kova', items, lambda name, ds: 'Квартирные')

# ---- TRX: the doors of one series side by side (Тренд and Тренд мини, the three Фаворит…)
TRX_SERIES = [  # the start of the title after «Входная дверь TRX» → the series, the model's own words
    ('ЭКОНОМ МЕТ/МЕТ', 'Эконом', 'МЕТ/МЕТ'), ('ЭКОНОМ МЕТ/ПАН', 'Эконом', 'МЕТ/ПАН'),
    ('Тренд мини', 'Тренд', 'Мини'), ('Тренд', 'Тренд', ''),
    ('ТРЕНД МЕТ/МЕТ МИНИ', 'Тренд МЕТ/МЕТ', 'Мини'), ('ТРЕНД МЕТ/МЕТ', 'Тренд МЕТ/МЕТ', ''),
    ('ТРЕНД 2 МЕТ/МЕТ', 'Тренд 2 МЕТ/МЕТ', ''), ('ТРИАДА МЕТ/МЕТ', 'Триада МЕТ/МЕТ', ''), ('ДУО МЕТ/МЕТ', 'Дуо МЕТ/МЕТ', ''),
    ('Нео зеркало', 'Нео зеркало', ''), ('Фаворит', 'Фаворит', ''), ('Мираж', 'Мираж', ''), ('Бренд', 'Бренд', ''),
    ('Некст', 'Некст', ''), ('Вектор', 'Вектор', ''), ('Альфа', 'Альфа', ''), ('ДМП EIS-60', 'ДМП EIS-60', ''),
    ('Термо Люкс', 'Термо Люкс', ''), ('Термо Эльбрус Ковка', 'Термо Эльбрус Ковка', 'Ковка'), ('Термо Эльбрус', 'Термо Эльбрус', '')]
order = []
for _, s, _ in TRX_SERIES:
    if s not in order:
        order.append(s)
items = []
for p in load(W('trx', 'site.json')):
    t = re.sub(r'^Входная дверь TRX\s+', '', p['title'])
    for start, s, own in sorted(TRX_SERIES, key=lambda x: -len(x[0])):
        if t.lower().startswith(start.lower()):
            rest = finish(t[len(start):])
            sep = ' ' if rest[:1].isdigit() else ', '  # «Ковка 1 муар черный…», «Мини, антик серебро»
            items.append((s, cap(own + sep + rest[:1].lower() + rest[1:]) if own else rest, p))
            break
    else:
        raise SystemExit('TRX: no series for ' + p['title'])
items.sort(key=lambda x: (order.index(x[0]), x[1]))
trx = series('trx', items, lambda name, ds: 'Уличные' if name.startswith('Термо') else 'Квартирные')

# ---- ADEMA: the catalogue's collections from the PDF; the site's doors that are not there yet join their collection
ad = load(W('adema', 'adema.json'))
ad_site = load(W('adema', 'site.json'))


def norm(s):
    s = s.lower().replace('ё', 'е').replace('-', ' ').replace('ривера', 'ривьера')
    s = re.sub(r'межкомнатная дверь|адема|в цвете|[,·/]', ' ', s)
    return ' '.join(sorted(s.split()))


GLASS = r'(ч[её]рное|матовое) стекло|стекло графит'


def site_key(p):
    t = p['title']
    # «Межкомнатная дверь Адема черное стекло…» is Адема 1 in the PDF catalogue
    t = re.sub(r'^Межкомнатная дверь Адема (черное|матовое)', r'Межкомнатная дверь Адема 1 \1', t)
    # outside the collection «Адема» (Адема 1, 26…33) the PDF names a door without its glass
    if not re.match(r'^Межкомнатная дверь Адема \d', t):
        t = re.sub(GLASS, ' ', t, flags=re.I)
    return norm(t)


def model_key(c, m):
    t = m['title']
    if c['slug'] != 'adema':
        t = re.sub(GLASS, ' ', re.sub(r'^(\S+?)-(\d)', r'\1 \2', t), flags=re.I)
    return norm(t)


have = {}
for c in ad:
    for m in c['models']:
        have[model_key(c, m)] = (c, m)
SIZES = ['Размеры полотна', '400, 600, 700, 800, 900 × 2000 мм']
added, matched, photo = [], set(), {}
for p in ad_site:
    k = site_key(p)
    if k in have:
        c, m = have[k]
    else:
        # a door the PDF has not got: Адема 11 and the like go to the collection «Адема», the rest by the series' name
        name = re.sub(r'^Межкомнатная дверь Адема\s+', '', p['title'])
        c = next((x for x in ad if name.lower().startswith(x['name'].lower() + ' ') and x['slug'] != 'adema'), None) or \
            next(x for x in ad if x['slug'] == 'adema')
        n = max(int(x['code'].rsplit('-', 1)[1]) for x in c['models']) + 1
        m = re.match(r'^(.*?)\s+(черное стекло|матовое стекло|стекло графит)?\s*в цвете\s+(.+)$', name)
        title = name if not m else '%s · %s%s' % (m.group(1), cap(m.group(3)), (', ' + m.group(2).replace('черное', 'чёрное')) if m.group(2) else '')
        if c['slug'] == 'adema':
            title = 'Адема ' + title
        m = {'code': 'adema-%s-%d' % (c['slug'], n), 'title': title, 'img': p['photo']}
        c['models'].append(m)
        have[k] = (c, m)
        added.append(m['code'] + ' ' + title)
    matched.add(id(c))
    photo[m['code']] = p['photo']
for c in ad:
    if id(c) in matched:
        c['specs'] = [r for r in (c.get('specs') or []) if r[0] != SIZES[0]] + [SIZES]

for f, d in (('kova', kova), ('trx', trx)):
    save(W(f, f + '.json'), [{k: v for k, v in c.items()} | {'models': [{'code': m['code'], 'title': m['title']} for m in c['models']]} for c in d])
save(W('adema', 'adema.json'), ad)
print('Kova', len(kova), 'series', sum(len(c['models']) for c in kova), 'doors')
print('TRX', len(trx), 'series', sum(len(c['models']) for c in trx), 'doors')
print('ADEMA on the site', len(ad_site), 'photos', len(photo), 'added', added)

if '--manifest' in sys.argv:
    out = [[m['code'], m['photo'], f] for f, d in (('kova', kova), ('trx', trx)) for c in d for m in c['models']]
    out += [[code, url, 'adema'] for code, url in sorted(photo.items())]
    save(sys.argv[sys.argv.index('--manifest') + 1], out)
