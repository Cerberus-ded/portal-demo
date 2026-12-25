import { DOCS, ITEMS, PROEKT, itemsIn } from '#lib/server/catalog.ts';

// «Невада 249x500» здесь просто «Невада»
const view = (code: string) => {
	const i = ITEMS.find((x) => x.code === code)!;
	return { s: i.s, slug: i.slug, code, brand: i.brand, name: i.name.replace(/\s+\d+[xх×]\d+$/, ''), tour: i.tour!, pic: i.pic! };
};

export const load = () => ({
	hero: view(PROEKT.hero),
	examples: PROEKT.examples.map(view),
	plan: PROEKT.plan,
	toured: itemsIn('plitka').filter((i) => i.tour).length,
	consentV: DOCS.soglasie.v
});
