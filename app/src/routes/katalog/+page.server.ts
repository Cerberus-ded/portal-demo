import { ITEMS, SECTIONS, brandLine, coverOf, itemsIn } from '#lib/server/catalog.ts';
import { picClass } from '#lib/kinds.ts';
import { brandCount, collections } from '#lib/text.ts';

// обзор каталога: наполненные разделы карточками, остальные строкой «скоро»
const LEAD: Record<string, string> = { mezhkomnatnye: 'LORD-NOVITA-FELICIA', vhodnye: 'TOREX-ULTIMATUM-PRO' };

export const load = () => {
	const full = [],
		soon = [];
	for (const s of SECTIONS) {
		const items = itemsIn(s.id);
		if (!items.length && !s.brands) {
			soon.push({ id: s.id, name: s.name });
			continue;
		}
		const lead = items.find((x) => x.code === LEAD[s.id]) || items[0];
		full.push({
			id: s.id, short: s.short, brands: brandLine(s.id), count: items.length ? collections(items.length) : brandCount(s.brands!.length),
			// раздел из одних брендов: своего товара нет, на карточке фото раздела с главной
			cls: lead ? picClass(lead) : 'pic pic--int',
			pic: lead ? coverOf(lead) : { u: 'photos/k-santehnika-640.webp', w: 640, h: 640 },
			alt: lead ? lead.name + ', ' + lead.brand : s.name
		});
	}
	return { full, soon, total: ITEMS.length };
};
