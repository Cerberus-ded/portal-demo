// Куда уходит заявка. Салон включил приём заявок в админке: на сервер (static/api/index.php), оттуда в админку и письмом
// на почту салона. Не включил или сервера нет: заявка и статусы лежат только в браузере посетителя, как в демо.
import { call } from './api.ts';
import { live } from './live.svelte.ts';
import type { Order } from './types.ts';

const ORDERS = 'portal-orders',
	MARKS = 'portal-order-status';
export const STATUS: [string, string][] = [
	['new', 'Новая'],
	['talk', 'Связались'],
	['work', 'В работе'],
	['closed', 'Закрыта']
];

function read<T>(key: string, empty: T): T {
	try {
		const v = JSON.parse(localStorage.getItem(key) || 'null');
		return v ?? empty;
	} catch {
		return empty;
	}
}
function write(key: string, v: unknown) {
	localStorage.setItem(key, JSON.stringify(v));
	window.dispatchEvent(new CustomEvent('portal-orders'));
}

/** отправить заявку; возвращает её номер (сервер меняет номер, если такой уже занят) */
export async function sendOrder(order: Order): Promise<string> {
	await live.load();
	if (live.orders) return (await call<{ id: string }>('order', order)).id;
	write(ORDERS, read<Order[]>(ORDERS, []).concat([order]));
	return order.id;
}
export const listOrders = () =>
	read<Order[]>(ORDERS, []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
export const marks = () => read<Record<string, string>>(MARKS, {});
export function setMark(id: string, status: string) {
	write(MARKS, { ...marks(), [id]: status });
}
export const freshCount = () => {
	const m = marks();
	return listOrders().filter((o) => !m[o.id] || m[o.id] === 'new').length;
};

// экран менеджера и счётчик в верхней полосе обновляются сами: заявка из этой вкладки или из соседней
export function watchOrders(cb: () => void) {
	const onStorage = (ev: StorageEvent) => {
		if (ev.key === ORDERS || ev.key === MARKS) cb();
	};
	window.addEventListener('storage', onStorage);
	window.addEventListener('portal-orders', cb);
	return () => {
		window.removeEventListener('storage', onStorage);
		window.removeEventListener('portal-orders', cb);
	};
}

// «Начать демо заново»: стирает заявки, статусы, корзину и размеры калькулятора в этом браузере
export function resetDemo() {
	for (const k of [ORDERS, MARKS, 'cart', 'calc']) localStorage.removeItem(k);
	window.dispatchEvent(new CustomEvent('portal-orders'));
}
