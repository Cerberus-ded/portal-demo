// Каталог на сервере сборки: читается один раз при пререндере, в браузер уходит только то, что нужно странице.
import data from './generated/catalog.json';
import { brandCount, collections } from '../text.ts';
import { isTile, sidesOf } from '../kinds.ts';
import type { Card, Doc, Item, Kit, NavSection, Pic, Report, Sant, Section } from '../types.ts';

export const F: Record<string, string> = data.F;
export const SECTIONS = data.sections as Section[];
export const ITEMS = data.items as unknown as Item[];
export const DOCS = data.docs as unknown as Record<string, Doc>;
export const LEGAL = data.legal as Record<string, string>;
export const METRIKA = String(data.metrika || '');
export const MAX = String(data.max || '');
export const SITE = String(data.site || '');
export const SANT = data.sant as unknown as Sant;
export const FOTO = data.foto as Report[];
/** цвета отделки входных дверей: фабрика → номер цвета → название */
export const COLORS = data.colors as Record<string, Record<string, string>>;

const kits = import.meta.glob<Kit>('./generated/kit/*.json', { eager: true, import: 'default' });
export const kitOf = (item: Item): Kit | null => (item.kit ? kits[`./generated/kit/${item.dir}-${item.coll}.json`] || null : null);

export const section = (id: string) => SECTIONS.find((s) => s.id === id);
export const itemsIn = (id: string) => ITEMS.filter((i) => i.s === id);

// самая длинная сторона среди всей плитки каталога, см: крупно вся плитка показана в одном масштабе
export const TILE_MAX = Math.max(0, ...ITEMS.filter(isTile).flatMap((i) => i.vars.map((x) => sidesOf(x)?.long.n || 0)));

function brandsOf(id: string) {
	const seen: string[] = [];
	for (const x of itemsIn(id)) if (!seen.includes(x.brand)) seen.push(x.brand);
	return seen.length ? seen : section(id)?.brands || [];
}
// Подпись под разделом: четыре фабрики и сколько ещё, чтобы строка не разрасталась в абзац.
export function brandLine(id: string) {
	const all = brandsOf(id),
		more = all.length - 4;
	return more > 0 ? all.slice(0, 4).join(', ') + ' и ещё ' + more : all.join(', ');
}
/** раздел каталога, где есть коллекции фабрики */
export const sectionOfBrand = (brand: string) => ITEMS.find((i) => i.brand === brand)?.s;

export const nav = (): NavSection[] =>
	SECTIONS.map((s) => {
		const n = itemsIn(s.id).length;
		return {
			id: s.id, name: s.name, short: s.short, n, brands: brandLine(s.id),
			tag: n ? collections(n) : s.brands ? brandCount(s.brands.length) : 'скоро',
			mark: n ? String(n) : s.brands ? 'бренды' : 'скоро'
		};
	});

/** картинка коллекции: интерьер, обложка каталога или её модель с обложки */
export function coverOf(i: Item): Pic {
	const v = i.vars[i.cover || 0];
	return i.pic || { u: v.s, w: v.sw, h: v.sh };
}
export function card(i: Item): Card {
	const fins: string[] = [];
	for (const v of i.vars) if (F[v.fin] && !fins.includes(F[v.fin])) fins.push(F[v.fin]);
	return {
		s: i.s, brand: i.brand, name: i.name, code: i.code, slug: i.slug, f: i.f, any: i.any, pair: i.pair, flat: i.flat, ci: i.ci,
		n: i.vars.length, pic: coverOf(i), alt: i.vars[i.cover || 0].name + ', ' + i.brand, fins
	};
}
