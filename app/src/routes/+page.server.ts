import { FOTO, MAX, SANT, itemsIn, section, sectionOfBrand } from '#lib/server/catalog.ts';
import { brandCount, collections } from '#lib/text.ts';

// список из ТЗ и присланных каталогов: фабрика с коллекциями в каталоге ведёт в свой раздел с фильтром
const FACTS: [string, string[]][] = [
	['Двери', ['Лорд', 'Зодчий', 'Аэлита', 'Андора', 'Лист', 'Адема', 'Энтро', 'Хорошие двери', 'Хамелеон', 'Торекс', 'Кова и TRX', 'Дорстон и Тайгер', 'Берсеркер', 'Мастино', 'Макрус']],
	['Плитка', ['Global Tile', 'Artkera', 'Дако', 'Ennface', 'Eternal', 'ITACA', 'LB Ceramics']],
	['Напольные покрытия', ['Таркетт', 'Laminext', 'Кастамону', 'Арома', 'Royal Floor']],
	['Обои', ['Marburg', 'Grandeco', 'Rasch', 'Artsimple', 'Hygge', 'Andrea Rossi', 'Alessandro Allori', 'Bernardo Bartalucci', 'Roberto Borzagi', 'Ортограф']]
];

export const load = () => {
	// цифра на карточке раздела: «216 коллекций», «55 брендов» или «Скоро»
	const fig = (...ids: string[]) => {
		const n = ids.reduce((k, id) => k + itemsIn(id).length, 0), own = section(ids[0])?.brands?.length;
		return n ? collections(n) : own ? brandCount(own) : null;
	};
	return {
		rooms: { mezhkomnatnye: fig('mezhkomnatnye', 'vhodnye'), plitka: fig('plitka'), poly: fig('poly'), oboi: fig('oboi'), santehnika: fig('santehnika') },
		facts: FACTS.map(([name, brands]) => ({ name, brands: brands.map((b) => ({ name: b, sec: sectionOfBrand(b) ?? null })) })),
		sant: SANT.brands.map((b) => b.name),
		foto: FOTO,
		max: MAX
	};
};
