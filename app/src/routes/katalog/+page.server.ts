import { ITEMS, SECTIONS, itemsIn } from '#lib/server/catalog.ts';
import { brandCount, collections } from '#lib/text.ts';

// обзор каталога: те же пять карточек, что на главной, остальные разделы строкой «скоро».
// Двери одной карточкой, межкомнатные и входные переключают кнопки под заголовком раздела.
// Фото разделов photos/k-<имя>-640.webp делает tools/room_photos.py
const ROOMS: Record<string, [string, string]> = {
	mezhkomnatnye: ['dveri', 'Бирюзовая межкомнатная дверь в светлой стене'],
	plitka: ['plitka', 'Стена из плитки под белый мрамор и бирюзовое кресло'],
	poly: ['poly', 'Гостиная с полом под дуб'],
	oboi: ['oboi', 'Стена с серыми обоями, столик с вазой'],
	santehnika: ['santehnika', 'Раковина на бирюзовой тумбе и круглое зеркало']
};

export const load = () => {
	const full = [],
		soon = [];
	for (const s of SECTIONS) {
		const n = itemsIn(s.id).length;
		if (!n && !s.brands) {
			soon.push({ id: s.id, name: s.name });
			continue;
		}
		if (s.id === 'vhodnye') continue;
		const doors = s.id === 'mezhkomnatnye';
		const all = doors ? n + itemsIn('vhodnye').length : n;
		const [pic, alt] = ROOMS[s.id];
		full.push({ id: s.id, ids: doors ? [s.id, 'vhodnye'] : [s.id], short: doors ? 'Двери' : s.short, count: all ? collections(all) : brandCount(s.brands!.length), pic, alt });
	}
	return { full, soon, total: ITEMS.length };
};
