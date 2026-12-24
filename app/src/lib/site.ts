import type { Contacts } from './types.ts';

// Салон: адрес и имя. Одно место на весь сайт.
export const SALON = {
	name: 'Портал',
	tagline: 'отделочные материалы',
	city: 'Димитровград',
	address: 'Димитровград, улица Гончарова, 11',
	addressShort: 'Гончарова, 11',
	near: 'напротив ТК «Эра»',
	map: 'https://yandex.ru/maps/?text=%D0%94%D0%B8%D0%BC%D0%B8%D1%82%D1%80%D0%BE%D0%B2%D0%B3%D1%80%D0%B0%D0%B4%2C%20%D1%83%D0%BB%D0%B8%D1%86%D0%B0%20%D0%93%D0%BE%D0%BD%D1%87%D0%B0%D1%80%D0%BE%D0%B2%D0%B0%2C%2011',
	addressLegal: 'Ульяновская обл., г. Димитровград, ул. Гончарова, 11',
	vk: 'https://vk.ru/portaldd'
};
// Телефон и часы работы меняет салон в админке: страницы берут их из src/lib/live.svelte.ts, а здесь то,
// что видно, пока в админке их не трогали. Часы: будни, суббота, воскресенье; null — выходной.
export const CONTACTS: Contacts = { phone: '79962203622', max: '', note: '', week: ['10:00', '18:00'], sat: ['10:00', '16:00'], sun: ['10:00', '16:00'] };

// Пока false, все страницы закрыты от поисковиков (noindex, nofollow) и robots.txt запрещает обход.
// Откроем (true) уже на хостинге, по слову владельца (24.12.2026). Фото для сайта дали сами фабрики.
// robots.txt и sitemap.xml пишет scripts/import.mjs, он читает этот переключатель отсюда.
export const INDEXING = false;
// Корзина, экран менеджера и админка в поиске не нужны никогда.
export const PRIVATE = ['/korzina', '/zayavki', '/admin'];
