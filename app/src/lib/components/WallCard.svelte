<script lang="ts">
	// Карточка дизайна обоев: квадратное фото с миниатюрами интерьеров, характеристики артикула, другие цвета того же рисунка.
	// Цены нет. Данные артикулов грузятся файлом при первом открытии (item.designs). Перенесено из r31/cat.js (buildWall).
	import { file } from '#lib';
	import { swiper } from '#lib/fit.ts';
	import Zoom from './Zoom.svelte';
	import type { Design, Item } from '#lib/types.ts';

	let {
		item,
		at = $bindable(0),
		onCart,
		onForm
	}: { item: Item; at: number; onCart: (i: number) => void; onForm: (i: number) => void } = $props();

	// характеристики коллекции, когда у артикула своих нет: как их называет карточка
	const KEYS: Record<string, string> = { 'Размер рулона': 'Размеры', Страна: 'Производство', 'Страна происхождения': 'Производство', 'Раппорт (см)': 'Раппорт' };
	const ROWS = ['Производство', 'Размеры', 'Раппорт', 'Основа', 'Покрытие', 'Вес'];

	let dlg: HTMLDialogElement;
	let body: HTMLElement;
	let shut: HTMLButtonElement;
	let zoom: Zoom | undefined = $state();
	let shown = $state(false), added = $state(false), pic = $state(0);
	let designs = $state.raw<Record<string, Design>>({});
	let from = '';

	const x = $derived(item.vars[at]);
	const n = $derived(item.vars.length);
	const inf = $derived<Design>(designs[x.code] || {});
	const art = $derived(inf.a || x.name.replace(/,.*$/, ''));
	// что это за полотно, когда это не рулон: «бордюр», «панно»
	const what = $derived(/,\s*(.+)$/.exec(x.name)?.[1]);
	const specs = $derived.by(() => {
		const own: Record<string, string> = Object.fromEntries(inf.s || []);
		if (!inf.s) for (const [k, v] of item.specs || []) {
			const key = KEYS[k] || k;
			if (v && ROWS.includes(key) && !own[key]) own[key] = v;
		}
		const rows: [string, string][] = [['Тип товара', what ? 'Обои, ' + what : 'Обои'], ['Бренд', item.brand], ['Коллекция', item.name], ['Артикул производителя', art]];
		return rows.concat(ROWS.filter((k) => own[k]).map((k): [string, string] => [k, own[k]]));
	});
	const pics = $derived([x.l].concat(Array.from({ length: inf.n || 0 }, (_, k) => `foto/${item.dir}/n/${x.code}-${k + 1}.webp`)));
	const src = $derived(file(pics[pic] || pics[0]));
	const alt = $derived((pic ? 'Интерьер с обоями ' : 'Обои ') + item.brand + ' ' + item.name + ', артикул производителя ' + art);
	const same = $derived(inf.g ? item.vars.map((y, i) => ({ y, i })).filter(({ y }) => designs[y.code]?.g === inf.g) : []);

	function pick(i: number) {
		at = i;
		pic = 0;
		added = false;
	}
	const move = (k: number) => n > 1 && pick((at + k + n) % n);
	const swipe = swiper(move);

	export function open(i: number) {
		pick(i);
		shown = true;
		if (!dlg.open) dlg.showModal();
		body.scrollTop = 0;
		shut.focus();
		const url = item.designs;
		if (!url || from === url) return;
		fetch(file(url)).then((r) => (r.ok ? r.json() : Promise.reject(new Error('designs ' + r.status)))).then((d) => {
			if (item.designs === url) { designs = d; from = url; }
		}).catch(() => {
			/* без данных артикула карточка показывает характеристики коллекции */
		});
	}
	const enlarge = () => zoom?.open(src, alt);
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
<dialog class="wcard" aria-label={`Обои ${item.brand}, ${item.name}, артикул производителя ${art}`} bind:this={dlg}
	onclick={(ev) => { if (ev.target === dlg) dlg.close(); }}
	onkeydown={(ev) => {
		if (zoom?.isOpen()) return;
		if (ev.key === 'ArrowLeft') { ev.preventDefault(); move(-1); }
		if (ev.key === 'ArrowRight') { ev.preventDefault(); move(1); }
	}}>
	<div class="wcard__box">
		<div class="wcard__head">
			<dl class="wcard__ids">
				<div><dt>бренд</dt><dd>{item.brand}</dd></div>
				<div><dt>коллекция</dt><dd>{item.name}</dd></div>
				<div><dt>артикул производителя</dt><dd>{art}</dd></div>
			</dl>
			<button type="button" class="wcard__x" bind:this={shut} onclick={() => dlg.close()}>Закрыть</button>
		</div>
		<div class="wcard__body" bind:this={body}>
			<div class="wcard__media">
				<div class={['wcard__main', { 'wcard__main--int': pic > 0 }]} role="presentation" {...swipe.on}>
					{#if shown}<img class="wcard__img" {src} {alt} decoding="async" onclick={() => { if (!swipe.swiped()) enlarge(); }} />{/if}
					<div class="wcard__nav">
						<button type="button" class="wcard__arrow wcard__arrow--prev" aria-label="Предыдущий дизайн" hidden={n < 2} onclick={() => move(-1)}>←</button>
						<button type="button" class="wcard__arrow wcard__arrow--next" aria-label="Следующий дизайн" hidden={n < 2} onclick={() => move(1)}>→</button>
					</div>
					<button type="button" class="wcard__zoom" onclick={enlarge}>⤢ Увеличить</button>
				</div>
				<div class="wcard__thumbs" hidden={pics.length < 2}>
					{#if shown && pics.length > 1}
						{#each pics as u, k (u)}
							<button type="button" class="wcard__thumb" aria-label={k ? 'Интерьер ' + k : 'Рисунок обоев'} aria-pressed={k === pic} onclick={() => (pic = k)}>
								<img src={file(k ? u : x.s)} alt="" loading="lazy" decoding="async" />
							</button>
						{/each}
					{/if}
				</div>
			</div>
			<div class="wcard__info">
				<h3 class="wcard__h">Характеристики</h3>
				<table class="wcard__specs">
					<tbody>{#each specs as [k, v] (k)}<tr><th>{k}</th><td>{v}</td></tr>{/each}</tbody>
				</table>
				<div class="wcard__colors" hidden={same.length < 2}>
					<p class="wcard__h">Другие цвета</p>
					<div class="wcard__swatches">
						{#each same as { y, i } (y.code)}
							<button type="button" class="wcard__swatch" title={y.name} aria-label={'Цвет ' + y.name} aria-current={i === at ? 'true' : undefined} onclick={() => i !== at && pick(i)}>
								<img class="wcard__swatch-img" src={file(y.s)} alt="" decoding="async" />
							</button>
						{/each}
					</div>
				</div>
				<div class="wcard__acts">
					<button type="button" class="btn" onclick={() => { dlg.close(); onForm(at); }}>Оставить заявку</button>
					<button type="button" class="btn btn--outline" onclick={() => { onCart(at); added = true; }}>{added ? 'Добавлено' : 'В корзину'}</button>
				</div>
				<p class="wcard__note">Образцы этих обоев можно посмотреть в салоне: цвет и фактуру по экрану не выбрать.</p>
			</div>
		</div>
	</div>
	<Zoom bind:this={zoom} />
</dialog>
