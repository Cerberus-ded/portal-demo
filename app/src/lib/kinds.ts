// Чем коллекции разделов отличаются друг от друга: как назвать их позиции, что подсказать в заявке. Перенесено из r31/cat.js.
import { plural } from './text.ts';
import type { Item, Variant } from './types.ts';

type Kind = Pick<Item, 's'> & Partial<Pick<Item, 'flat' | 'any' | 'ci' | 'pair'>>;

/** входные двери фабрики называют сериями, межкомнатные — коллекциями */
export const isSeries = (i: Kind) => i.s === 'vhodnye';
/** позиции: основная плитка, декоры, бордюры */
export const isTile = (i: Kind) => i.s === 'plitka';
/** дизайны: рисунок обоев во весь кадр */
export const isWall = (i: Kind) => i.s === 'oboi';

export function units(i: Kind, n: number) {
	if (isTile(i)) return plural(n, 'позиция', 'позиции', 'позиций');
	if (isWall(i)) return plural(n, 'дизайн', 'дизайна', 'дизайнов');
	if (i.flat) return plural(n, 'декор', 'декора', 'декоров');
	return plural(n, 'модель', 'модели', 'моделей');
}

/** подписи страницы коллекции */
export function words(i: Kind) {
	const tile = isTile(i), wall = isWall(i), series = isSeries(i);
	return {
		/** «Плитка 20×80», «Дверь Punta 1»: подпись фото */
		alt: tile ? 'Плитка ' : wall ? 'Обои ' : i.flat ? 'Декор ' : 'Дверь ',
		list: i.any ? 'Пример дизайна' : series ? 'Модели серии' : tile ? 'Плитка коллекции' : wall ? 'Дизайны коллекции' : i.flat ? 'Декоры коллекции' : 'Модели коллекции',
		tap: i.pair ? 'снаружи и изнутри, нажмите, чтобы рассмотреть' : tile ? 'нажмите на плитку, чтобы рассмотреть' : wall ? 'нажмите на дизайн, чтобы рассмотреть'
			: i.flat ? 'нажмите на декор, чтобы рассмотреть' : 'нажмите на дверь, чтобы рассмотреть',
		chosen: tile ? 'Выбрана плитка' : wall ? 'Выбран дизайн' : i.flat ? 'Выбран декор' : 'Выбрана модель',
		total: series ? 'Моделей в серии' : tile ? 'Позиций в коллекции' : wall ? 'Дизайнов в коллекции' : i.flat ? 'Декоров в коллекции' : 'Моделей в коллекции',
		hint: tile ? 'Площадь пола или стен, какая плитка нравится, нужны ли клей, затирка и укладка'
			: wall ? 'Размеры комнаты, какой дизайн нравится, нужны ли клей и поклейка'
			: i.flat ? 'Площадь комнаты, какой декор нравится, нужны ли подложка, плинтус и укладка'
			: i.any ? 'Размер проёма, сторона открывания, какой дизайн нравится снаружи и изнутри, нужен ли замер'
			: series ? 'Размер проёма, сторона открывания, какая модель и цвет нравятся, нужен ли замер'
			: 'Размер проёма, сторона открывания, покрытие и цвет, нужен ли замер'
	};
}

const kindOf = (i: Pick<Item, 'f'>) => ([] as string[]).concat(i.f.kind || [])[0] || '';
/** чем позиция раздела зовётся в карточке товара: t тип товара, id её имя в шапке, alt подпись фото, mates заголовок соседних */
export function cardWords(i: Kind & Pick<Item, 'f'>, x: Pick<Variant, 'k' | 'a'>) {
	if (isWall(i)) return { t: 'Обои', id: 'артикул производителя', alt: 'Обои ', mates: 'Другие дизайны коллекции' };
	if (isTile(i)) return { t: x.k || kindOf(i) || 'Плитка', id: x.a ? 'артикул производителя' : 'плитка', alt: 'Плитка ', mates: 'Плитка коллекции' };
	if (i.flat) return { t: kindOf(i) || 'Напольное покрытие', id: 'декор', alt: 'Декор ', mates: 'Другие декоры коллекции' };
	if (isSeries(i)) {
		const where = kindOf(i) === 'Уличные' ? ', уличная' : kindOf(i) === 'Квартирные' ? ', квартирная' : '';
		return { t: 'Входная дверь' + where, id: i.any ? 'дизайн' : 'модель', alt: 'Дверь ', mates: 'Другие модели серии' };
	}
	return { t: 'Межкомнатная дверь', id: 'модель', alt: 'Дверь ', mates: 'Другие модели коллекции' };
}
/** «Авеню 1 | стекло гладкое», «Вега-3 · Оазис»: до знака модель, после него её исполнение */
export const baseName = (x: Pick<Variant, 'name'>) => x.name.split(/ [|·] /)[0];

/** у плитки артикул стоит отдельной строкой, в названии он лишний */
export const nameOf = (i: Kind, x: Pick<Variant, 'name' | 'a'>) => (isTile(i) && x.a ? x.name.replace(/, арт\. .*$/, '') : x.name);

/** картинка коллекции: интерьер плитки во всю карточку или обложка каталога обоев целиком */
export const picClass = (i: Kind, other = 'pic') => (i.ci === 2 ? 'pic pic--book' : i.ci ? 'pic pic--int' : other);

type Side = { t: string; n: number };
/** общий масштаб плитки, см: столько помещается почти во всё фото карточки */
const TILE_REF = 120;
/** в коллекциях с крупными плитами (Ennface, до 300 см) масштаб свой, по самой длинной: иначе вся остальная плитка была бы мелкой */
export const tileMax = (item: Item) => Math.max(TILE_REF, ...item.vars.map((x) => sidesOf(x)?.long.n || 0));
/** размер «20×80» в см: длинная и короткая сторона */
export function sidesOf(x: Pick<Variant, 'z'>): { long: Side; short: Side } | null {
	const p = String(x.z || '').split('×').map((t) => ({ t: t.trim(), n: parseFloat(t.replace(',', '.')) }));
	if (p.length !== 2 || !(p[0].n > 0) || !(p[1].n > 0)) return null;
	return p[0].n >= p[1].n ? { long: p[0], short: p[1] } : { long: p[1], short: p[0] };
}
