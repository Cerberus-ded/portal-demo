import { error } from '@sveltejs/kit';
import { SANT, SECTIONS, card, itemsIn, section } from '#lib/server/catalog.ts';

export const entries = () => SECTIONS.map((s) => ({ section: s.id }));

export const load = ({ params }) => {
	const sec = section(params.section);
	if (!sec) error(404, 'Такого раздела нет');
	// раздел из брендов (сантехника): вместо коллекций логотипы по категориям
	return { sec, cards: itemsIn(sec.id).map(card), sant: sec.brands ? SANT : null };
};
