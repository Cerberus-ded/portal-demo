// Корзина живёт в браузере покупателя (localStorage «cart», как в демо). Цен в ней нет. Работает и без приёма заявок:
// это список, с которым звонят или пишут в салон.
import { cardWords } from './kinds.ts';
import { lineOf, qtyUnit } from './text.ts';
import type { CartLine, Item, Line } from './types.ts';

const KEY = 'cart';
const same = (a: Line, b: Line) => a.s === b.s && a.code === b.code && a.vcode === b.vcode;

/** строка корзины для модели i. Двери штуками, а сколько метров и рулонов, посчитает менеджер */
export function cartLine(item: Item, i: number, F: Record<string, string>): CartLine {
	const x = item.vars[i];
	return { ...lineOf(item, x, qtyUnit(item) === 'шт.' ? 1 : null, F), pic: x.s, kind: cardWords(item, x).t, art: x.a };
}

class Cart {
	lines = $state<CartLine[]>([]);
	ready = $state(false);

	load() {
		if (this.ready || typeof localStorage === 'undefined') return;
		this.read();
		this.ready = true;
		// корзину поменяли в соседней вкладке
		window.addEventListener('storage', (ev) => ev.key === KEY && this.read());
	}
	private read() {
		const list: CartLine[] = [];
		try {
			const kept = JSON.parse(localStorage.getItem(KEY) || '[]');
			// одна строка на товар: повторы, сохранённые прежней корзиной, складываются
			for (const l of Array.isArray(kept) ? kept : []) {
				const was = list.find((x) => same(x, l));
				if (was) was.qty = (was.qty || 0) + (l.qty || 0) || null;
				else list.push(l);
			}
		} catch {
			/* пустая корзина */
		}
		this.lines = list;
	}
	private save() {
		try {
			localStorage.setItem(KEY, JSON.stringify(this.lines));
		} catch {
			/* приватное окно: корзина живёт до закрытия вкладки */
		}
	}
	has(l: Line) {
		return this.lines.some((x) => same(x, l));
	}
	add(l: CartLine) {
		this.load();
		if (!this.has(l)) this.set([...this.lines, l]);
	}
	set(lines: CartLine[]) {
		this.lines = lines;
		this.save();
	}
	/** двери не меньше одной штуки; метраж и рулоны можно не указывать */
	setQty(l: CartLine, q: number) {
		q = Math.min(9999, Math.round(q * 100) / 100);
		l.qty = q > 0 ? q : l.unit === 'шт.' ? 1 : null;
		this.save();
	}
}

export const cart = new Cart();
