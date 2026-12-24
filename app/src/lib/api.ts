// Запросы к серверной части сайта: static/api/index.php.
import { file } from '#lib';

export class ApiError extends Error {
	status: number;
	constructor(status: number, message: string) {
		super(message);
		this.status = status;
	}
}

/** без body — чтение, с body — действие; ошибка приходит готовой фразой по-русски */
export async function call<T>(what: string, body?: object): Promise<T> {
	let r: Response;
	try {
		r = await fetch(file('api/index.php') + '?do=' + what, body && {
			method: 'POST',
			// заголовок X-Portal чужой сайт поставить не может: так сервер отличает свои запросы
			headers: body instanceof FormData ? { 'X-Portal': '1' } : { 'X-Portal': '1', 'Content-Type': 'application/json' },
			body: body instanceof FormData ? body : JSON.stringify(body)
		});
	} catch {
		throw new ApiError(0, 'Нет связи с сайтом. Проверьте интернет и попробуйте ещё раз.');
	}
	let v: (T & { error?: string }) | null = null;
	try {
		v = await r.json();
	} catch {
		/* ответил не наш сервер: разберёмся ниже */
	}
	if (!r.ok || !v) throw new ApiError(r.ok ? 501 : r.status, v?.error || (r.status === 413 ? 'Файл слишком большой для хостинга.' : 'Сервер не ответил как нужно. Попробуйте ещё раз.'));
	return v;
}
