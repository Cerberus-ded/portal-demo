<script lang="ts">
	// Дверь, декор или плитка крупно: снимок на весь экран, листание, заявка и корзина прямо отсюда. Перенесено из r31/cat.js (buildViewer).
	// Приближения (лупы) нет: по просьбе салона снимок показываем целиком. Плитка вся в одном масштабе, с подписями сторон.
	import { tick } from 'svelte';
	import { file } from '#lib';
	import { fitImage, swiper } from '#lib/fit.ts';
	import { isSeries, isTile, nameOf, sidesOf, tileMax, TILE_REF, words } from '#lib/kinds.ts';
	import type { Item } from '#lib/types.ts';

	let {
		item,
		at = $bindable(0),
		onCart,
		onForm
	}: { item: Item; at: number; onCart: (i: number) => void; onForm: (i: number) => void } = $props();

	const DIM_GAP = 30; // место под подписи сторон, как в catalog.css (.viewer__fig[data-dims])
	let dlg: HTMLDialogElement;
	let stage: HTMLElement;
	let img: HTMLImageElement | undefined = $state();
	let shut: HTMLButtonElement;
	let added = $state(false);
	/** какое крупное фото уже приехало: пока оно едет, стоит мелкое */
	let loaded = $state('');
	/** плитка увеличена нажатием во всю сцену */
	let zoomed = $state(false);
	let dims = $state<{ w: string; h: string } | null>(null);
	let shown = $state(false);

	const x = $derived(item.vars[at]);
	const n = $derived(item.vars.length);
	const tile = $derived(isTile(item));
	const sides = $derived(tile && !zoomed ? sidesOf(x) : null);
	const ref = $derived(tileMax(item));

	function fit() {
		if (!img || !dlg.open) return;
		dims = null;
		fitImage(img, stage, (land) => {
			if (!sides) return null;
			// плитка лежит, как у фабрики на фото: у альбомной длинная сторона по ширине
			const w = land ? sides.long : sides.short, h = land ? sides.short : sides.long;
			dims = { w: w.t + ' см', h: h.t + ' см' };
			return { w: w.n, h: h.n, ref, gap: DIM_GAP };
		});
	}
	export function open(i: number) {
		at = i;
		added = zoomed = false;
		shown = true;
		if (!dlg.open) dlg.showModal();
		tick().then(fit);
		shut.focus();
	}
	function move(k: number) {
		if (n < 2) return;
		at = (at + k + n) % n;
		added = false;
	}
	const swipe = swiper(move);
	function zoom() {
		if (!tile || swipe.swiped()) return;
		zoomed = !zoomed;
		tick().then(fit);
	}
	const facts = $derived(
		tile ? [x.k, x.a ? 'артикул производителя ' + x.a : '', x.z ? x.z + ' см' : '', x.o ? 'из коллекции ' + x.o : ''].filter(Boolean).map((t) => ' · ' + t).join('') : ''
	);
</script>

<svelte:window onresize={fit} />

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
<dialog class={['viewer', { 'viewer--tile': tile }]} data-big={tile && zoomed ? '' : undefined} aria-label={words(item).alt.trim() + ' крупно'} bind:this={dlg}
	onkeydown={(ev) => {
		if (ev.key === 'ArrowLeft') { ev.preventDefault(); move(-1); }
		if (ev.key === 'ArrowRight') { ev.preventDefault(); move(1); }
	}}
	onclick={(ev) => {
		// клик мимо снимка и панели закрывает
		if (ev.target === dlg || ev.target === stage) dlg.close();
	}}>
	<div class="viewer__stage" role="presentation" bind:this={stage} {...swipe.on}>
		{#if shown}
			<span class="viewer__fig" data-dims={dims ? '' : undefined}>
				<img class="viewer__img" bind:this={img} src={file(loaded === x.l ? x.l : x.s)} alt={words(item).alt + x.name + ', ' + item.brand} decoding="async" onload={fit} onclick={zoom} />
				<span class="viewer__dim viewer__dim--w" aria-hidden="true"><span>{dims?.w}</span></span>
				<span class="viewer__dim viewer__dim--h" aria-hidden="true"><span>{dims?.h}</span></span>
			</span>
			{#key x.l}<img src={file(x.l)} alt="" hidden onload={() => (loaded = x.l)} />{/key}
		{/if}
	</div>
	<div class="viewer__bar">
		<div class="viewer__what">
			<p class="viewer__name">{nameOf(item, x)}</p>
			<p class="viewer__sub">
				{item.brand}{isSeries(item) ? ', серия ' : ', коллекция '}{item.name}{x.on ? ' · на фото: ' + x.on : ''}{facts}{n > 1 ? ` · ${at + 1} из ${n}` : ''}
			</p>
			<p class="viewer__hint">
				{#if tile}{zoomed ? 'Нажмите на плитку, чтобы вернуть масштаб.' : (ref > TILE_REF ? 'Плитки коллекции' : 'Все плитки') + ' в одном масштабе. Нажмите на плитку, чтобы увеличить.'}{/if}
				{#if n > 1}{tile ? 'Соседние: ' : 'Соседние модели: '}стрелки или пальцем вбок.{/if}
			</p>
		</div>
		<div class="viewer__acts">
			<button type="button" class="viewer__btn" hidden={n < 2} onclick={() => move(-1)}>← Предыдущая</button>
			<button type="button" class="viewer__btn" hidden={n < 2} onclick={() => move(1)}>Следующая →</button>
			<button type="button" class="viewer__btn" onclick={() => { onCart(at); added = true; }}>{added ? 'Добавлено' : 'В корзину'}</button>
			<button type="button" class="viewer__btn viewer__btn--main" onclick={() => { dlg.close(); onForm(at); }}>Оставить заявку</button>
			<button type="button" class="viewer__btn" bind:this={shut} onclick={() => dlg.close()}>Закрыть</button>
		</div>
	</div>
</dialog>
