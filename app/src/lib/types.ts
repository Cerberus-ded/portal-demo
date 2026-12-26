// Данные каталога, как их собирает демо-версия (tools/build31.mjs) и переносит scripts/import.mjs.
export type Spec = [string, string | null, string[]?];

export interface Variant {
	name: string;
	code: string;
	fin: string;
	on?: string;
	/** плитка: тип, артикул производителя, размер в см («20×80»), коллекция компаньона */
	k?: string;
	a?: string;
	z?: string;
	o?: string;
	/** фото модели: мелкое (s) и крупное (l), путь от корня сайта, и размеры мелкого */
	s: string;
	l: string;
	sw: number;
	sh: number;
}

export interface Pic {
	u: string;
	w: number;
	h: number;
}

export interface Item {
	s: string;
	brand: string;
	name: string;
	code: string;
	slug: string;
	dir: string;
	coll: string;
	cover: number;
	url?: string;
	f: Record<string, string[] | string | undefined>;
	vars: Variant[];
	/** дизайн серии любой на выбор (Торекс, Мастино) */
	any?: number;
	/** входная дверь: на фото она снаружи и изнутри рядом, карточки шире */
	pair?: number;
	/** полы, плитка, обои: фото квадратное, во весь кадр */
	flat?: number;
	/** обои: у каждого дизайна своя карточка, данные артикулов в файле designs */
	lf?: number;
	designs?: string;
	/** картинка коллекции отдельным файлом: 1 — интерьер плитки, 2 — обложка каталога обоев */
	ci?: number;
	pic?: Pic;
	/** 3D-тур и примерочная на сайте фабрики */
	tour?: string;
	fit?: string;
	about?: string;
	specs?: Spec[];
	specNote?: string[];
	more?: string[];
	sizes?: string;
	kit?: number;
	fin?: { m?: string[]; p?: string[]; i?: string[] };
}

/** карточка коллекции в сетке раздела: без описаний и характеристик */
export type Card = Pick<Item, 's' | 'brand' | 'name' | 'code' | 'slug' | 'f' | 'any' | 'pair' | 'flat' | 'ci'> & {
	n: number;
	pic: Pic;
	alt: string;
	/** для фильтра по цвету модели, как в демо (variantLevel) */
	fins: string[];
};

export interface Facet {
	id: string;
	label: string;
	opts?: string[];
	variantLevel?: boolean;
	/** размеры «20×60»: по сторонам, а не как попались */
	num?: boolean;
}

export interface Section {
	id: string;
	name: string;
	short: string;
	intro: string;
	facets: Facet[];
	soon?: boolean;
	/** раздел показан брендами, а не коллекциями (сантехника) */
	brands?: string[];
}

export interface Brand {
	id: string;
	name: string;
	cats: string[];
	/** размеры логотипа photos/brands/<id>.webp, если он есть */
	logo?: [number, number];
}
export interface Sant {
	cats: { id: string; name: string }[];
	brands: Brand[];
}

/** обои: данные артикула из файла designs: артикул, характеристики, группа «другие цвета», сколько интерьеров */
export interface Design {
	a?: string;
	s?: [string, string][];
	g?: string;
	n?: number;
}

/** часы работы: с какого и до какого часа; null — выходной */
export type Hours = [string, string] | null;
export interface Contacts {
	/** 11 цифр, первая 7 */
	phone: string;
	max: string;
	/** объявление о графике: «31 декабря до 15:00» */
	note: string;
	week: Hours;
	sat: Hours;
	sun: Hours;
}
export interface Promo {
	id: string;
	title: string;
	/** последний день, ГГГГ-ММ-ДД; пусто — без срока */
	until: string;
	terms: string;
	/** что участвует; пусто — весь каталог */
	goods?: Good[];
	/** так место в каталоге называли до goods: читает goodsOf (goods.ts) */
	sec?: string;
	brand?: string;
}
/** что участвует в акции: раздел s, бренд в нём, коллекция (code, slug, name) или её модель (v — код, model — название) */
export interface Good {
	s: string;
	brand?: string;
	name?: string;
	code?: string;
	slug?: string;
	v?: string;
	model?: string;
	/** фото от корня сайта */
	pic?: string;
}
/** правки салона из админки, как их отдаёт сервер посетителям (static/api/index.php, shown) */
export interface SalonSite {
	v: 1;
	/** заявки уходят на сервер; false — сайт ещё не принимает заявки */
	orders: boolean;
	promos?: Promo[];
	reports?: Report[];
	hiddenReports?: string[];
	contacts?: Contacts;
	hidden: { s: string; code: string }[];
}

/** фотоотчёт главной: готовый объект и его фото */
export interface Report {
	id: string;
	photos: { s: string; l: string; w: number; h: number }[];
}

export interface NavSection {
	id: string;
	name: string;
	short: string;
	n: number;
	/** что писать вместо числа коллекций: «55 брендов», «скоро» */
	tag: string;
	/** то же коротко, для колонки разделов: «бренды», «скоро» */
	mark: string;
}

export interface KitTile {
	u: string;
	w: number;
	h: number;
	c?: string;
	sw?: number;
	k?: number;
}

export interface Kit {
	m?: string[];
	dev: KitTile[];
	hw: KitTile[];
	base: { t: string; i: KitTile[] }[];
	opts: { c: string; t?: string; x: string[]; i: KitTile[] }[];
	more: { c: string; x: string }[];
}

export type DocBlock = ['p' | 'h3', string] | ['ul', string[]];
export interface Doc {
	title: string;
	v: string;
	blocks: DocBlock[];
}

export interface Line {
	s: string;
	brand: string;
	coll: string;
	code: string;
	slug?: string;
	variant: string;
	vcode: string;
	finish?: string;
	unit: string;
	qty: number | null;
}
/** строка корзины: к позиции заявки фото, тип товара и артикул, чтобы показать её без данных коллекции */
export interface CartLine extends Line {
	pic?: string;
	kind?: string;
	art?: string;
}

export interface Order {
	id: string;
	at: string;
	lines: Line[];
	name: string;
	phone: string;
	via: 'call' | 'max' | 'telegram';
	comment: string;
	consent: { given: boolean; v: string; at: string };
	/** ниже то, что добавляет сервер: статус, кто его поставил, false — письмо о заявке не ушло */
	status?: string;
	by?: string;
	mail?: false;
}
