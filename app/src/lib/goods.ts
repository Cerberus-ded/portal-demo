// Что участвует в акции: раздел, бренд, коллекция или одна модель. Название, адрес и фото лежат в самой акции,
// чтобы главной не нужно было грузить ради них весь каталог.
import { href } from '#lib';
import type { Good, Promo } from './types.ts';

/** у акций, сохранённых до выбора товаров, был только раздел и фабрика */
export const goodsOf = (p: Promo): Good[] => p.goods ?? (p.sec ? [{ s: p.sec, brand: p.brand }] : []);
export const goodKey = (g: Good) => [g.s, g.brand, g.code, g.v].map((x) => x || '').join('|');
/** «Пунта 3», «Nuvia, 36701», «Лорд», «Двери межкомнатные» */
export const goodTitle = (g: Good) =>
	(g.model ? (g.model.startsWith(g.name || ' ') ? g.model : `${g.name}, ${g.model}`) : g.name || g.brand || 'Раздел каталога').replace(/, арт\. .*$/, '');
export const goodHref = (g: Good) =>
	g.slug ? href.item(g.s, g.slug, g.v ? '?v=' + encodeURIComponent(g.v) : '') : href.section(g.s, g.brand ? '?brand=' + encodeURIComponent(g.brand) : '');
