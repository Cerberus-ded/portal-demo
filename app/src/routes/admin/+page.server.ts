import { FOTO, ITEMS, LEGAL, SECTIONS } from '#lib/server/catalog.ts';

// чего не хватает в документах сайта: админка напоминает об этом перед включением заявок
const NAMES: Record<string, string> = { name: 'наименование ИП', inn: 'ИНН', ogrn: 'ОГРНИП', email: 'почта салона', responsible: 'ответственный за данные', processor: 'хостинг, который хранит заявки' };

export const load = () => ({
	sections: SECTIONS.map((s) => ({ id: s.id, name: s.name, brands: [...new Set(ITEMS.filter((i) => i.s === s.id).map((i) => i.brand))] })),
	foto: FOTO.map((r) => ({ id: r.id, photos: r.photos })),
	holes: Object.entries(NAMES).filter(([k]) => !LEGAL[k]).map(([, v]) => v)
});
