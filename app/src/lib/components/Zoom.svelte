<script lang="ts">
	// Фото обоев крупно поверх карточки: не меньше своего размера (на телефоне шире экрана, его двигают пальцем),
	// нажатие на фото — целиком на экране и обратно; закрывается кнопкой или Esc. Перенесено из r31/cat.js (openZoom).
	import { tick } from 'svelte';

	let dlg: HTMLDialogElement;
	let stage: HTMLElement;
	let im: HTMLImageElement | undefined = $state();
	let src = $state(''), alt = $state(''), hint = $state('');
	let whole = false;

	function size() {
		const w = im?.naturalWidth, h = im?.naturalHeight;
		if (!im || !w || !h || !dlg.open) return;
		const k = Math.min(stage.clientWidth / w, stage.clientHeight / h), big = Math.min(Math.max(1, k), 1.5), s = whole ? Math.min(k, big) : big;
		im.style.width = Math.floor(w * s) + 'px';
		im.style.height = Math.floor(h * s) + 'px';
		const pan = w * s > stage.clientWidth + 1 || h * s > stage.clientHeight + 1;
		hint = pan ? 'Двигайте фото пальцем. Нажмите на фото, чтобы увидеть целиком.' : big > k + 0.01 ? 'Нажмите на фото, чтобы увеличить.' : '';
		stage.scrollLeft = (stage.scrollWidth - stage.clientWidth) / 2;
		stage.scrollTop = (stage.scrollHeight - stage.clientHeight) / 2;
	}
	export function open(u: string, a: string) {
		src = u;
		alt = a;
		whole = false;
		if (!dlg.open) dlg.showModal();
		tick().then(size);
	}
	export const isOpen = () => !!dlg?.open;
</script>

<svelte:window onresize={size} />

<!-- клики внутри этого окна не доходят до карточки под ним -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
<dialog class="wzoom" aria-label="Фото крупно" bind:this={dlg} onclick={(ev) => ev.stopPropagation()}>
	<div class="wzoom__stage" bind:this={stage}>
		{#if src}<img class="wzoom__img" bind:this={im} {src} {alt} decoding="async" onload={size} onclick={() => { whole = !whole; size(); }} />{/if}
	</div>
	<button type="button" class="wzoom__x" onclick={() => dlg.close()}>Закрыть</button>
	<p class="wzoom__hint" hidden={!hint}>{hint}</p>
</dialog>
