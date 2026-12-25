// node scripts/server-check.mjs — проверка серверной части (static/api/index.php): вход, права, заявки, правки, фото.
// Нужен PHP в командной строке. Работает во временной папке, сайт и настоящие данные не трогает.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'portal-')), WWW = join(TMP, 'www'), DATA = join(TMP, 'portal-data'), MAIL = join(TMP, 'mail.txt');
mkdirSync(join(WWW, 'api'), { recursive: true });
copyFileSync(join(APP, 'static/api/index.php'), join(WWW, 'api/index.php'));
// вместо почты хостинга: письма складываются в файл
writeFileSync(join(TMP, 'sendmail.sh'), `#!/bin/sh\n[ -f "${TMP}/nomail" ] && exit 1\ncat >> "${MAIL}"\n`);
chmodSync(join(TMP, 'sendmail.sh'), 0o755);

const PORT = 18000 + (process.pid % 2000), AT = `http://127.0.0.1:${PORT}`;
const php = spawn('php', ['-d', `sendmail_path=${join(TMP, 'sendmail.sh')}`, '-S', `127.0.0.1:${PORT}`, '-t', WWW], { stdio: ['ignore', 'ignore', 'pipe'] });
let log = '';
php.stderr.on('data', (d) => (log += d));

/** один браузер со своей cookie */
function client() {
	let jar = '';
	return async (what, body, head = { 'X-Portal': '1' }) => {
		const form = body instanceof FormData;
		const r = await fetch(`${AT}/api/index.php?do=${what}`, {
			method: body ? 'POST' : 'GET', headers: { ...(jar && { cookie: jar }), ...(body && head) }, body: body ? (form ? body : JSON.stringify(body)) : undefined
		});
		const set = r.headers.get('set-cookie');
		if (set) jar = set.split(';')[0];
		return { code: r.status, set, ...(await r.json()) };
	};
}
const mails = () => (existsSync(MAIL) ? readFileSync(MAIL, 'utf8') : '');
const unthrottle = () => rmSync(join(DATA, 'throttle'), { recursive: true, force: true });
const order = (more = {}) => ({
	id: '2412-AB12', name: 'Иван', phone: '8 (900) 111-22-33', via: 'max', comment: 'Позвоните\nпосле шести', consent: { given: true, v: '24 декабря 2026' },
	lines: [{ s: 'poly', brand: 'Арома', coll: 'Albero SPC', code: 'X', variant: 'Brugge 111', vcode: 'Y', unit: 'м²', qty: 10.5, calc: null, finish: '' }], ...more
});
// 1×1 PNG: сервер проверяет, что пришла картинка
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const pics = (s = PNG, l = PNG) => {
	const f = new FormData();
	f.append('s', new Blob([s]), 's.php');
	f.append('l', new Blob([l]), 'l.jpg');
	return f;
};

const tests = {
	async 'первый вход только с кодом из файла'() {
		assert.deepEqual([(await a('state')).setup, (await a('state')).user], [true, null]);
		assert.ok(existsSync(join(DATA, 'kod.txt')) && !DATA.startsWith(WWW));
		const me = { login: 'Vladelec', name: 'Владелец', password: 'pervyj-parol' };
		assert.equal((await a('setup', { ...me, code: 'НЕТ' })).code, 403);
		const code = readFileSync(join(DATA, 'kod.txt'), 'utf8').trim();
		assert.equal((await a('setup', { ...me, password: 'korotkij', code })).code, 400);
		const r = await a('setup', { ...me, code: code.toLowerCase() });
		assert.equal(r.user.login, 'vladelec');
		assert.match(r.set, /HttpOnly/i);
		assert.match(r.set, /SameSite=Strict/i);
		assert.ok(!existsSync(join(DATA, 'kod.txt')));
		assert.equal((await b('setup', { ...me, login: 'chuzhoj', code })).code, 409);
		assert.ok(!readFileSync(join(DATA, 'users.json'), 'utf8').includes('pervyj'));
	},
	async 'без входа закрыто всё, кроме сайта и заявки'() {
		for (const w of ['content', 'orders', 'people']) assert.equal((await b(w)).code, 401, w);
		for (const w of ['save', 'mark', 'drop', 'mailtest', 'person', 'personoff', 'photo']) assert.equal((await b(w, {})).code, 401, w);
		assert.equal((await b('site')).code, 200);
		assert.equal((await b('chto-ugodno')).code, 404);
	},
	async 'запрос с чужого сайта не проходит'() {
		assert.equal((await a('save', { part: 'promos', value: [], rev: 0 }, {})).code, 403);
	},
	async 'заявки выключены, пока нет почты и согласия владельца'() {
		assert.equal((await b('order', order())).code, 409);
		assert.equal((await a('save', { part: 'orders', value: { on: true, mail: [] }, rev: 0 })).code, 400);
		assert.equal((await a('save', { part: 'orders', value: { on: true, mail: ['ne pochta'] }, rev: 0 })).code, 400);
		const r = await a('save', { part: 'orders', value: { on: true, mail: ['salon@example.ru'] }, rev: 0 });
		assert.equal(r.content.orders.on, true);
		const site = JSON.parse(readFileSync(join(WWW, 'salon/site.json'), 'utf8'));
		assert.equal(site.orders, true);
		assert.ok(!JSON.stringify(site).includes('example.ru'), 'почта не видна посетителям');
	},
	async 'заявка ложится в админку и уходит письмом'() {
		assert.equal((await b('order', order({ consent: { given: false } }))).code, 400);
		assert.equal((await b('order', order({ phone: '123' }))).code, 400);
		assert.equal((await b('order', order({ lines: [] }))).code, 400);
		assert.equal((await b('order', order({ name: 'Иван\r\nBcc: x@y.ru' }))).id, '2412-AB12');
		const twin = await b('order', order({ id: '../../x' }));
		assert.match(twin.id, /^\d{4}-[A-Z0-9]{4}$/);
		assert.notEqual((await b('order', order())).id, '2412-AB12', 'занятый номер меняется');
		const { orders } = await a('orders');
		assert.equal(orders.length, 3);
		const o = orders.find((x) => x.id === '2412-AB12');
		assert.deepEqual([o.phone, o.status, o.via, o.lines[0].qty, o.comment], ['+7 (900) 111-22-33', 'new', 'max', 10.5, 'Позвоните\nпосле шести']);
		assert.ok(!/^Bcc:/m.test(mails()), 'лишних заголовков в письме нет');
		const text = Buffer.from(mails().split(/\r?\n\r?\n/)[1].replace(/\s/g, ''), 'base64').toString();
		assert.match(text, /Арома, Albero SPC, Brugge 111, 10,5 м²/);
		assert.match(text, /\+7 \(900\) 111-22-33/);
		assert.match(text, /\/admin\//);
	},
	async 'письмо не ушло: заявка всё равно сохранена'() {
		writeFileSync(join(TMP, 'nomail'), '');
		const { id, code } = await b('order', order());
		rmSync(join(TMP, 'nomail'));
		assert.equal(code, 200);
		assert.equal((await a('orders')).orders.find((o) => o.id === id).mail, false);
	},
	async 'статус, удаление, срок хранения год'() {
		assert.equal((await a('mark', { id: '2412-AB12', status: 'oj' })).code, 400);
		const m = (await a('mark', { id: '2412-AB12', status: 'talk' })).orders.find((o) => o.id === '2412-AB12');
		assert.deepEqual([m.status, m.by], ['talk', 'Владелец']);
		assert.equal((await a('drop', { id: '../users' })).code, 400);
		const f = join(DATA, 'orders/2412-AB12.json'), o = JSON.parse(readFileSync(f, 'utf8'));
		writeFileSync(f, JSON.stringify({ ...o, at: '2025-01-01T00:00:00Z' }));
		assert.equal((await a('orders')).orders.length, 3);
		assert.ok(!existsSync(f));
		const { orders } = await a('orders');
		assert.equal((await a('drop', { id: orders[0].id })).orders.length, 2);
	},
	async 'акции: проверка полей и защита от затирания чужой правки'() {
		const p = { id: 'abc123', title: ' Двери\u0000 <b>Лорд</b> ', until: '2026-12-31', terms: '', goods: [{ s: 'mezhkomnatnye', brand: 'Лорд', name: '' }] };
		assert.equal((await a('save', { part: 'promos', value: [{ ...p, until: '2026-02-31' }], rev: 0 })).code, 400);
		assert.equal((await a('save', { part: 'promos', value: [{ ...p, title: '' }], rev: 0 })).code, 400);
		assert.equal((await a('save', { part: 'promos', value: [p], rev: 0 })).content.promos[0].title, 'Двери <b>Лорд</b>');
		assert.deepEqual((await b('site')).promos[0].goods, [{ brand: 'Лорд', s: 'mezhkomnatnye' }]);
		assert.equal((await a('save', { part: 'promos', value: [], rev: 0 })).code, 409);
		const g = { s: 'plitka', brand: 'NewTrend', name: 'Конор', code: 'NEWTREND-KONOR', slug: 'newtrend-konor', v: 'WT9KON00', model: 'Конор белый', pic: 'foto/newtrend/s/WT9KON00.webp' };
		for (const bad of [{ s: '' }, { s: '../x' }, { slug: '' }, { slug: 'a/../b' }, { slug: ['x'] }, { pic: 'https://evil.ru/a.webp' }, { pic: 'foto/../../a.webp' }, { pic: 'foto/a.webp\n' }])
			assert.equal((await a('save', { part: 'promos', value: [{ ...p, goods: [{ ...g, ...bad }] }], rev: 1 })).code, 400, JSON.stringify(bad));
		assert.equal((await a('save', { part: 'promos', value: [{ ...p, goods: Array(61).fill(g) }], rev: 1 })).code, 400);
		assert.equal((await a('save', { part: 'promos', value: [{ ...p, goods: [g, { s: 'oboi' }] }], rev: 1 })).content.promos[0].goods.length, 2);
		assert.equal((await a('save', { part: 'promos', value: [], rev: 2 })).content.rev.promos, 3);
		assert.equal((await a('save', { part: 'users', value: [], rev: 0 })).code, 400);
	},
	async 'контакты и скрытые коллекции'() {
		const c = { phone: '+7 (996) 220-36-23', max: '', note: '31 декабря до 15:00', week: ['10:00', '18:00'], sat: ['10:00', '16:00'], sun: null };
		for (const bad of [{ phone: '12' }, { max: 'javascript:alert(1)' }, { max: 'https://evil.ru/max.ru/' }, { week: ['18:00', '10:00'] }, { sat: ['10:00'] }, { sat: { a: 1 } }])
			assert.equal((await a('save', { part: 'contacts', value: { ...c, ...bad }, rev: 0 })).code, 400, JSON.stringify(bad));
		assert.equal((await a('save', { part: 'contacts', value: c, rev: 0 })).content.contacts.phone, '79962203623');
		await a('save', { part: 'hidden', value: [{ s: 'poly', code: 'AR-X', brand: 'Арома', name: 'X' }], rev: 0 });
		const s = await b('site');
		assert.deepEqual([s.contacts.sun, s.hidden], [null, [{ s: 'poly', code: 'AR-X' }]]);
	},
	async 'фото: только картинки, лишние удаляются, копия для сайта восстанавливается'() {
		assert.equal((await a('photo', pics(Buffer.from('<?php echo 1;')))).code, 400);
		const { photo } = await a('photo', pics());
		assert.match(photo.s, /^salon\/foto\/[a-f0-9]{16}-480\.png$/);
		assert.equal((await fetch(`${AT}/${photo.l}`)).status, 200);
		assert.equal((await a('save', { part: 'reports', value: [{ id: 'x1', photos: [{ ...photo, s: 'salon/foto/../../api/index.php' }] }], rev: 0 })).code, 400);
		assert.equal((await a('save', { part: 'reports', value: [{ id: 'x1', photos: [photo] }], rev: 0 })).code, 200);
		// сайт залили заново и папку salon стёрли
		rmSync(join(WWW, 'salon'), { recursive: true });
		assert.equal((await b('site')).reports[0].photos[0].s, photo.s);
		assert.equal((await fetch(`${AT}/${photo.l}`)).status, 200);
		// объект удалили: через сутки его фото стираются
		for (const d of [join(DATA, 'foto'), join(WWW, 'salon/foto')]) for (const f of readdirSync(d)) utimesSync(join(d, f), 1, 1);
		await a('save', { part: 'reports', value: [], rev: 1 });
		assert.deepEqual([readdirSync(join(DATA, 'foto')), readdirSync(join(WWW, 'salon/foto'))], [[], []]);
	},
	async 'второй человек, смена пароля, закрытый вход'() {
		const n = { login: 'natalya', name: 'Наталья', password: 'vtoroj-parol' };
		assert.equal((await a('person', { ...n, mine: 'ne tot' })).code, 403);
		assert.equal((await a('person', { ...n, mine: 'pervyj-parol' })).people.length, 2);
		assert.equal((await b('login', { login: 'Natalya', password: 'vtoroj-parol' })).user.name, 'Наталья');
		assert.equal((await b('orders')).code, 200);
		assert.equal((await a('person', { ...n, password: 'tretij-parol', mine: 'pervyj-parol' })).code, 200);
		assert.equal((await b('orders')).code, 401, 'после смены пароля старый вход закрыт');
		await b('login', { login: 'natalya', password: 'tretij-parol' });
		assert.equal((await a('personoff', { login: 'vladelec', mine: 'pervyj-parol' })).code, 400);
		assert.equal((await a('personoff', { login: 'natalya', mine: 'pervyj-parol' })).people.length, 1);
		assert.equal((await b('orders')).code, 401);
		await a('logout', {});
		assert.equal((await a('orders')).code, 401);
	},
	async 'подбор пароля и поток заявок останавливаются'() {
		unthrottle();
		const codes = [];
		for (let i = 0; i < 11; i++) codes.push((await b('login', { login: 'vladelec', password: 'mimo' + i })).code);
		assert.deepEqual([codes[9], codes[10]], [403, 429]);
		unthrottle();
		let last;
		for (let i = 0; i < 21; i++) last = await b('order', order());
		assert.equal(last.code, 429);
	}
};

const a = client(), b = client();
let bad = 0;
try {
	for (let i = 0; i < 50; i++) if (await fetch(AT).then(() => true, () => new Promise((ok) => setTimeout(ok, 100, false)))) break;
	for (const [name, run] of Object.entries(tests))
		try {
			await run();
			console.log('✓ ' + name);
		} catch (e) {
			bad++;
			console.log(`✗ ${name}\n  ${e.message}\n  ${String(e.stack).split('\n').find((l) => l.includes('server-check')) || ''}`);
		}
	const own = log.split('\n').filter((l) => /portal:|PHP (Warning|Notice|Deprecated|Fatal)/.test(l));
	if (own.length) { bad++; console.log('✗ PHP пишет об ошибках:\n  ' + own.join('\n  ')); }
} finally {
	php.kill();
	rmSync(TMP, { recursive: true, force: true });
}
process.exit(bad ? 1 : 0);
