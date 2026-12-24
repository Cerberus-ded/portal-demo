// Состояние админки: кто вошёл, правки салона, заявки, сообщение вверху экрана.
import { ApiError, call } from '#lib/api.ts';
import { live } from '#lib/live.svelte.ts';
import type { Order, SalonSite } from '#lib/types.ts';

export interface Person {
	login: string;
	name: string;
}
export interface Content extends Partial<Omit<SalonSite, 'v' | 'orders' | 'hidden'>> {
	hidden?: { s: string; code: string; brand: string; name: string }[];
	orders?: { on: boolean; mail: string[] };
	rev?: Record<string, number>;
	last?: Record<string, { by: string; at: string }>;
}
export type Part = 'promos' | 'reports' | 'hiddenReports' | 'contacts' | 'hidden' | 'orders';

class Desk {
	/** loading: спрашиваем сервер; none: сервера нет */
	stage = $state<'loading' | 'none' | 'setup' | 'login' | 'in'>('loading');
	user = $state<Person | null>(null);
	content = $state.raw<Content>({});
	orders = $state.raw<Order[]>([]);
	msg = $state<{ text: string; bad: boolean } | null>(null);
	fresh = $derived(this.orders.filter((o) => (o.status || 'new') === 'new').length);

	say(text: string, bad = false) {
		this.msg = { text, bad };
	}
	/** действие с сервером; ошибку показывает сама. Возвращает, получилось ли */
	async run(work: () => Promise<void>, done = ''): Promise<boolean> {
		this.msg = null;
		try {
			await work();
			if (done) this.say(done);
			return true;
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) {
				this.stage = 'login';
				this.user = null;
			}
			this.say(e instanceof Error ? e.message : 'Не получилось. Попробуйте ещё раз.', true);
			return false;
		}
	}
	async start() {
		try {
			const s = await call<{ setup: boolean; user: Person | null }>('state');
			if (s.user) await this.enter(s.user);
			else this.stage = s.setup ? 'setup' : 'login';
		} catch (e) {
			// 404 и ответ не от PHP: сайт открыт без серверной части
			if (e instanceof ApiError && (e.status === 404 || e.status === 501)) this.stage = 'none';
			else {
				this.stage = 'login';
				this.say(e instanceof Error ? e.message : String(e), true);
			}
		}
	}
	async enter(user: Person) {
		const [c, o] = await Promise.all([call<{ content: Content }>('content'), call<{ orders: Order[] }>('orders')]);
		this.content = c.content;
		this.orders = o.orders;
		this.user = user;
		this.stage = 'in';
	}
	async leave() {
		await this.run(async () => {
			await call('logout', {});
			this.user = null;
			this.orders = [];
			this.stage = 'login';
		});
	}
	/** сохранить раздел целиком; rev не даст затереть правку, сделанную в другом окне */
	save(part: Part, value: unknown, done: string) {
		return this.run(async () => {
			try {
				this.content = (await call<{ content: Content }>('save', { part, value, rev: this.content.rev?.[part] ?? 0 })).content;
			} catch (e) {
				if (e instanceof ApiError && e.status === 409) this.content = (await call<{ content: Content }>('content')).content;
				throw e;
			}
		}, done);
	}
	/** тихо: по таймеру и при возвращении на вкладку */
	async pullOrders() {
		if (this.stage !== 'in') return;
		try {
			this.orders = (await call<{ orders: Order[] }>('orders')).orders;
		} catch (e) {
			if (e instanceof ApiError && e.status === 401) this.stage = 'login';
		}
	}
	/** «Наталья, 24 декабря, 13:20» */
	who(part: Part) {
		const l = this.content.last?.[part];
		return l ? `Последняя правка: ${l.by}, ${when(l.at)}` : '';
	}
}
export const desk = new Desk();
export const when = (at: string) => new Date(at).toLocaleString('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
/** подсказки админки берут из собранного сайта то, что ещё не меняли */
export const contactsNow = () => desk.content.contacts ?? live.contacts;
