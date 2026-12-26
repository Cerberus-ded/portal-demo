// Заявка уходит на сервер (static/api/index.php), оттуда в админку и письмом на почту салона. Форму, корзину и кнопки
// заявки посетитель видит, только когда салон включил приём заявок в админке (live.orders); иначе на их месте CallSalon.svelte.
import { call } from './api.ts';
import type { Order } from './types.ts';

export const STATUS: [string, string][] = [
	['new', 'Новая'],
	['talk', 'Связались'],
	['work', 'В работе'],
	['closed', 'Закрыта']
];

/** отправить заявку; возвращает её номер (сервер меняет номер, если такой уже занят) */
export const sendOrder = async (order: Order) => (await call<{ id: string }>('order', order)).id;
