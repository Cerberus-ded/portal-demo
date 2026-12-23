// Снимок во всю сцену с сохранением пропорций: мелкий исходник растягивается (не больше чем втрое),
// а не стоит маркой посреди экрана. Перенесено из r31/cat.js (fitTo).
export type Scale = { w: number; h: number; ref: number; gap: number };

/** scale(альбомный ли снимок) даёт стороны в см и общий масштаб: тогда снимок встаёт в масштабе, а не во всю сцену */
export function fitImage(img: HTMLImageElement, stage: HTMLElement, scale?: (land: boolean) => Scale | null) {
	let w = img.naturalWidth, h = img.naturalHeight;
	if (!w || !h || !stage.clientWidth) return;
	const cs = getComputedStyle(stage);
	const aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
	const ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
	const z = scale?.(w >= h);
	let k: number;
	if (z) {
		// самая крупная плитка каталога (по длинной стороне) встаёт во всю сцену, остальные меньше во столько же раз, что и в жизни
		k = Math.min(aw - z.gap, ah - z.gap) / z.ref;
		w = z.w;
		h = z.h;
	} else k = Math.min(aw / w, ah / h, 3);
	if (!(k > 0)) return;
	img.style.width = Math.floor(w * k) + 'px';
	img.style.height = Math.floor(h * k) + 'px';
}

/** палец вбок по фото: onmove(1) — следующее, onmove(-1) — предыдущее. swiped() — только что листали, нажатие не в счёт */
export function swiper(onmove: (k: number) => void) {
	let x: number | null = null, at = 0;
	return {
		swiped: () => Date.now() - at < 400,
		on: {
			onpointerdown: (ev: PointerEvent) => { x = ev.isPrimary ? ev.clientX : null; },
			onpointercancel: () => { x = null; },
			onpointerup: (ev: PointerEvent) => {
				if (x === null) return;
				const dx = ev.clientX - x;
				x = null;
				if (Math.abs(dx) > 48) { at = Date.now(); onmove(dx < 0 ? 1 : -1); }
			}
		}
	};
}
