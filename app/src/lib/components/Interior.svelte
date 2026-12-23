<script lang="ts">
	// Интерьер коллекции плитки: фото вверху страницы, по нажатию на весь экран. Закрывается кнопкой, Esc или нажатием на снимок.
	// Перенесено из r31/cat.js (renderDetail, openInterior).
	import { file } from '#lib';
	import { fitImage } from '#lib/fit.ts';
	import type { Item, Pic } from '#lib/types.ts';

	let { item, pic }: { item: Item; pic: Pic } = $props();
	let dlg: HTMLDialogElement;
	let stage: HTMLElement;
	let img: HTMLImageElement;
	let shut: HTMLButtonElement;
	const alt = $derived('Интерьер с плиткой ' + item.name + ', ' + item.brand);
	const fit = () => dlg?.open && fitImage(img, stage);
	function open() {
		dlg.showModal();
		fit();
		shut.focus();
	}
</script>

<svelte:window onresize={fit} />

<figure class="detail__hero">
	<button type="button" class="detail__hero-btn" aria-label="Открыть интерьер крупно" onclick={open}>
		<img class="detail__hero-img" src={file(pic.u)} width={pic.w} height={pic.h} {alt} decoding="async" />
		<span class="detail__hero-zoom">⤢ Крупно</span>
	</button>
</figure>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
<dialog class="viewer viewer--int" aria-label="Интерьер крупно" bind:this={dlg}
	onclick={(ev) => { if (ev.target === dlg || ev.target === stage || ev.target === img) dlg.close(); }}>
	<div class="viewer__stage" bind:this={stage}>
		<img class="viewer__img" bind:this={img} src={file(pic.u)} {alt} loading="lazy" decoding="async" onload={fit} />
	</div>
	<div class="viewer__bar">
		<div class="viewer__what">
			<p class="viewer__name">Коллекция {item.name} в интерьере</p>
			<p class="viewer__sub">{item.brand}</p>
		</div>
		<div class="viewer__acts"><button type="button" class="viewer__btn" bind:this={shut} onclick={() => dlg.close()}>Закрыть</button></div>
	</div>
</dialog>
