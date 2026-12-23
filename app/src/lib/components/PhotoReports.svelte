<script lang="ts">
	// Фотоотчёты главной: готовые объекты друг под другом, у каждого своя группа фото; по нажатию крупно на весь экран.
	// Перенесено из r31/home.body.html. Объекты перечислены в r31/foto.json, фото лежат в portal-media/foto.
	import { tick } from 'svelte';
	import { file } from '#lib';
	import type { Report } from '#lib/types.ts';

	let { list }: { list: Report[] } = $props();
	const FIRST = 4, STEP = 6;
	let open = $state(FIRST);
	const left = $derived(Math.max(0, list.length - open));

	let box: HTMLElement;
	let dlg: HTMLDialogElement;
	let track: HTMLElement;
	/** объект, который открыт крупно, и номер фото в нём */
	let big = $state<number | null>(null);
	let at = $state(0);
	const pics = $derived(big === null ? [] : list[big].photos);

	async function more() {
		const from = open;
		open += STEP;
		await tick();
		// фокус на первом открытом объекте, чтобы клавиатура продолжила с него
		box.querySelectorAll('.foto__obj')[from]?.querySelector<HTMLElement>('.foto__pic')?.focus({ preventScroll: true });
	}
	const alt = (obj: number, k: number) => `Объект ${obj + 1}, фото ${k + 1} из ${list[obj].photos.length}`;

	async function show(ev: MouseEvent, obj: number, k: number) {
		if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
		ev.preventDefault();
		big = obj;
		at = k;
		await tick();
		document.documentElement.classList.add('lbox-open');
		dlg.showModal();
		track.scrollLeft = k * track.clientWidth;
	}
	function go(k: number) {
		at = Math.max(0, Math.min(pics.length - 1, k));
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		track.scrollTo({ left: at * track.clientWidth, behavior: calm ? 'auto' : 'smooth' });
	}
	let settle: ReturnType<typeof setTimeout>;
	function scrolled() {
		clearTimeout(settle);
		settle = setTimeout(() => {
			if (big !== null) at = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
		}, 90);
	}
	function closed() {
		document.documentElement.classList.remove('lbox-open');
		big = null;
	}
	// телефон повернули: на экране остаётся то же фото
	const resized = () => dlg?.open && (track.scrollLeft = at * track.clientWidth);
	$effect(() => () => document.documentElement.classList.remove('lbox-open'));
</script>

<svelte:window onresize={resized} />

<div class="foto" bind:this={box}>
	{#each list.slice(0, open) as o, i (o.id)}
		<section class="foto__obj mat" aria-label={`Объект ${i + 1}, ${o.photos.length} фото`}>
			<ul class="foto__grid">
				{#each o.photos as p, k (p.s)}
					<li>
						<a class="foto__pic" href={file(p.l)} onclick={(ev) => show(ev, i, k)}
							><img src={file(p.s)} alt={alt(i, k)} width="480" height={Math.round((480 * p.h) / p.w)} loading="lazy" decoding="async" /></a
						>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>
{#if left}
	<p class="foto__foot"><button type="button" class="btn btn--outline" onclick={more}>Показать ещё {Math.min(STEP, left)} из {left}</button></p>
{/if}

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
<dialog class="lbox" aria-label="Фото объекта" bind:this={dlg} onclose={closed}
	onclick={(ev) => {
		// нажатие мимо фото закрывает
		if (ev.target === dlg || (ev.target as Element).classList.contains('lbox__slide')) dlg.close();
	}}
	onkeydown={(ev) => {
		if (ev.key === 'ArrowLeft') { ev.preventDefault(); go(at - 1); }
		else if (ev.key === 'ArrowRight') { ev.preventDefault(); go(at + 1); }
	}}>
	<div class="lbox__track" tabindex="-1" bind:this={track} onscroll={scrolled}>
		{#each pics as p, k (p.l)}
			<figure class="lbox__slide"><img src={file(p.l)} alt={alt(big!, k)} width={p.w} height={p.h} loading={Math.abs(k - at) > 1 ? 'lazy' : 'eager'} decoding="async" /></figure>
		{/each}
	</div>
	<p class="lbox__count" aria-live="polite">{at + 1} / {pics.length}</p>
	<button type="button" class="lbox__btn lbox__x" aria-label="Закрыть" onclick={() => dlg.close()}
		><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" /></svg></button
	>
	<button type="button" class="lbox__btn lbox__arrow lbox__arrow--prev" aria-label="Предыдущее фото" disabled={at === 0} onclick={() => go(at - 1)}
		><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M14.5 5.5 8 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg></button
	>
	<button type="button" class="lbox__btn lbox__arrow lbox__arrow--next" aria-label="Следующее фото" disabled={at >= pics.length - 1} onclick={() => go(at + 1)}
		><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="M9.5 5.5 16 12l-6.5 6.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg></button
	>
</dialog>
