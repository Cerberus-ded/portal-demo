// Фото с телефона бывают по 5–10 МБ: уменьшаем в браузере до двух размеров, как у собранных фотоотчётов (480 и 1280 px).
// Заодно из файла пропадает место съёмки: рисунок на холсте данных камеры не хранит.
import { call } from '#lib/api.ts';
import type { Report } from '#lib/types.ts';

function draw(img: HTMLImageElement, width: number): Promise<Blob> {
	const k = Math.min(1, width / img.naturalWidth, 2800 / img.naturalHeight);
	const c = document.createElement('canvas');
	c.width = Math.max(1, Math.round(img.naturalWidth * k));
	c.height = Math.max(1, Math.round(img.naturalHeight * k));
	const g = c.getContext('2d')!;
	g.imageSmoothingQuality = 'high';
	g.fillStyle = '#fff';
	g.fillRect(0, 0, c.width, c.height);
	g.drawImage(img, 0, 0, c.width, c.height);
	return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('Фото не уменьшилось, попробуйте другое.'))), 'image/jpeg', 0.84));
}

export async function upload(f: File): Promise<Report['photos'][number]> {
	const url = URL.createObjectURL(f);
	try {
		const img = new Image();
		await new Promise<void>((ok, no) => {
			img.onload = () => ok();
			img.onerror = () => no(new Error(`Файл «${f.name}» браузер не открывает. Сохраните фото как JPEG или PNG и загрузите снова.`));
			img.src = url;
		});
		const form = new FormData();
		form.append('s', await draw(img, 480), 's.jpg');
		form.append('l', await draw(img, 1280), 'l.jpg');
		return (await call<{ photo: Report['photos'][number] }>('photo', form)).photo;
	} finally {
		URL.revokeObjectURL(url);
	}
}
