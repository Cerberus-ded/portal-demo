// static/seek.json: краткий список каталога, который собирает scripts/import.mjs. По нему ищут и посетители, и админка.
export interface SeekItem {
	s: string;
	brand: string;
	name: string;
	code: string;
	slug: string;
	dir: string;
	cover?: number;
	/** картинка коллекции отдельным файлом: интерьер плитки, обложка каталога обоев */
	c?: string;
	/** t: адрес фото, когда он не foto/<фабрика>/s/<код>.webp */
	vars: { name: string; code: string; t?: string }[];
}
export interface SeekData {
	sections: { id: string; name: string; brands?: string[] }[];
	items: SeekItem[];
}
/** что нашёл createSeek: разделы и бренды (cuts), коллекции (hits); vi — номер найденной модели, -1 — коллекция целиком */
export interface Found {
	cuts: { sec: { id: string }; pick: { brand?: string[] }; keys: string[]; own?: string[] }[];
	hits: { e: { it: SeekItem }; vi: number }[];
}

/** фото строки: найденная модель, а у коллекции её картинка или модель с обложки */
export function picOf(it: Pick<SeekItem, 'dir' | 'cover' | 'c' | 'vars'>, vi = -1): string {
	if (vi < 0 && it.c) return it.c;
	const v = it.vars[vi >= 0 ? vi : it.cover || 0];
	return v.t || `foto/${it.dir}/s/${v.code}.webp`;
}
