// Правки салона из админки поверх собранного сайта: акции, фотоотчёты, телефон, часы, скрытые коллекции, приём заявок.
// Страницы собраны заранее, а правки лежат на сервере файлом salon/site.json: он читается при открытии сайта, поэтому
// изменения видны сразу, без пересборки. Нет сервера (локальный просмотр, хостинг без PHP): сайт работает как демо.
import { file } from '#lib';
import { CONTACTS } from './site.ts';
import { collections, phoneNice } from './text.ts';
import type { Contacts, Hours, NavSection, Promo, Report, SalonSite } from './types.ts';

const span = (h: Hours) => (h ? `с ${h[0]} до ${h[1]}` : 'выходной');
const same = (a: Hours, b: Hours) => JSON.stringify(a) === JSON.stringify(b);

/** «Будни», «с 10:00 до 18:00»: суббота и воскресенье с одинаковыми часами идут одной строкой */
export function hourRows(c: Pick<Contacts, 'week' | 'sat' | 'sun'>): [string, string][] {
	const week: [string, string] = ['Будни', c.week ? span(c.week) : 'выходные'];
	return same(c.sat, c.sun)
		? [week, ['Суббота и воскресенье', c.sat ? span(c.sat) : 'выходные']]
		: [week, ['Суббота', span(c.sat)], ['Воскресенье', span(c.sun)]];
}
/** сегодня в Димитровграде, ГГГГ-ММ-ДД: по этому дню акции заканчиваются */
export const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Ulyanovsk' });
export const isOver = (p: Promo) => !!p.until && p.until < today();
/** «до 31 декабря»; год пишем, только если он не нынешний */
export function untilText(until: string) {
	if (!until) return '';
	const [y, m, d] = until.split('-').map(Number);
	const words = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' });
	return 'до ' + words + (today().startsWith(y + '-') ? '' : ` ${y} года`);
}

class Live {
	/** ответ получен (или стало ясно, что сервера нет) */
	ready = $state(false);
	site = $state.raw<SalonSite | null>(null);
	private asked: Promise<void> | null = null;

	contacts = $derived<Contacts>(this.site?.contacts ?? CONTACTS);
	phone = $derived(phoneNice(this.contacts.phone));
	tel = $derived('tel:+' + this.contacts.phone);
	hours = $derived(hourRows(this.contacts).map(([d, h]) => d.toLowerCase() + ' ' + h).join(', '));
	everyDay = $derived(!!(this.contacts.week && this.contacts.sat && this.contacts.sun));
	/** сайт принимает заявки: они уходят на сервер салона */
	orders = $derived(!!this.site?.orders);
	promos = $derived((this.site?.promos ?? []).filter((p) => !isOver(p)));
	/** пункт меню «Акции»: пока ответа нет или это демо, он на месте */
	hasPromos = $derived(!this.site || this.promos.length > 0);
	private codes = $derived(new Set((this.site?.hidden ?? []).map((x) => x.code)));

	/** прочитать правки один раз; повторный вызов отдаёт то же обещание */
	load(): Promise<void> {
		return (this.asked ??= this.pull().then((s) => {
			this.site = s;
			this.ready = true;
		}));
	}
	private async pull(): Promise<SalonSite | null> {
		// копии для посетителей может не быть: сайт только что залили заново. Тогда её пересоберёт сервер
		for (const at of ['salon/site.json', 'api/index.php?do=site'])
			try {
				const r = await fetch(file(at), { cache: 'no-cache' });
				const s = r.ok ? await r.json() : null;
				if (s?.v === 1) return s;
			} catch {
				/* нет сети или вместо PHP отдали его текст: пробуем дальше */
			}
		return null;
	}
	isHidden(code: string) {
		return this.codes.has(code);
	}
	/** без коллекций, которые салон скрыл */
	shown<T extends { code: string }>(list: T[]): T[] {
		return this.codes.size ? list.filter((x) => !this.codes.has(x.code)) : list;
	}
	hiddenIn(...sections: string[]) {
		return (this.site?.hidden ?? []).filter((x) => sections.includes(x.s)).length;
	}
	/** меню и колонка разделов: число коллекций без скрытых */
	nav(list: NavSection[]): NavSection[] {
		return list.map((s) => {
			const off = this.hiddenIn(s.id), n = s.n - off;
			return off && s.n ? { ...s, n, tag: collections(n), mark: String(n) } : s;
		});
	}
	/** фотоотчёты: сначала добавленные салоном, потом собранные с сайтом, без скрытых */
	reports(built: Report[]): Report[] {
		const off = new Set(this.site?.hiddenReports ?? []);
		return (this.site?.reports ?? []).concat(off.size ? built.filter((r) => !off.has(r.id)) : built);
	}
}

export const live = new Live();
