// Список каталога для админки: большой, поэтому грузится один раз и только когда понадобился.
import { file } from '#lib';
import type { SeekData } from '#lib/seek/data.ts';

let asked: Promise<SeekData> | null = null;
export const catalog = (): Promise<SeekData> =>
	(asked ??= fetch(file('seek.json'))
		.then((r) => {
			if (!r.ok) throw new Error('seek ' + r.status);
			return r.json();
		})
		.catch(() => {
			asked = null;
			throw new Error('Список каталога не загрузился. Проверьте интернет и попробуйте ещё раз.');
		}));
