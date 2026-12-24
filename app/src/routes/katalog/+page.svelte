<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { href, file } from '#lib';
	import { live } from '#lib/live.svelte.ts';
	import { collections } from '#lib/text.ts';
	import Crumbs from '#lib/components/Crumbs.svelte';
	import Head from '#lib/components/Head.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	/** «216 коллекций» без тех, что салон скрыл */
	const count = (id: string, was: string) => (live.hiddenIn(id) ? collections(parseInt(was) - live.hiddenIn(id)) : was);

	// старые ссылки демо-версии (katalog.html#раздел-КОД, #раздел?brand=…) ведут на новые адреса
	onMount(() => {
		let h = location.hash.slice(1);
		try {
			h = decodeURIComponent(h);
		} catch {
			/* в адресе остался необработанный знак процента: читаем как есть */
		}
		const at = h.indexOf('?'), path = at < 0 ? h : h.slice(0, at), q = at < 0 ? '' : h.slice(at);
		const sec = data.full.concat(data.soon as never[]).find((s) => path === s.id || path.startsWith(s.id + '-') || path.startsWith(s.id + '/'));
		const to = ['soglasie', 'politika', 'cookie'].includes(path) ? href.doc(path)
			: path === 'korzina' ? href.cart()
			: path === 'zayavki' ? href.desk()
			: !sec ? null
			: path === sec.id ? href.section(sec.id, q)
			: href.item(sec.id, path.slice(sec.id.length + 1).toLowerCase());
		if (to) goto(to, { replaceState: true });
	});

	function open(ev: MouseEvent, to: string) {
		if (ev.ctrlKey || ev.metaKey || ev.shiftKey || (ev.target as Element).closest('a')) return;
		goto(to);
	}
</script>

<Head title="Каталог салона «Портал», Димитровград: двери, плитка, полы, обои, сантехника" og="Каталог салона «Портал», Димитровград"
	description="Межкомнатные и входные двери, ламинат, SPC и ПВХ-плитка в салоне «Портал», Димитровград: Лорд, Андора, Торекс, Мастино, Таркетт, Кастамону и другие фабрики. Каждая коллекция целиком, все модели и декоры. Цену и наличие называет менеджер." />

<main class="container">
	<Crumbs trail={[['Каталог']]} />
	<div class="pagehead">
		<h1>Каталог</h1>
		<p>
			Каталог собираем заново, по коллекциям фабрик. Межкомнатные двери: Лорд, Зодчий, Андора, Хамелеон, Адема и серия «Лайн», у каждой
			коллекции все её модели. Входные: двери Торекс, Мастино, Кова и TRX в квартиру и в частный дом. Плитка: керамогранит и керамическая плитка
			Global Tile, LB Ceramics, шести брендов Artkera Group, ITACA, Ennface и Eternal. Полы: ламинат, SPC и ПВХ-плитка Таркетт, Laminext, Кастамону, Арома
			и Royal Floor. Сантехника: бренды по категориям, от ванн до кухонных моек.
		</p>
		<button type="button" class="seekfield" data-seek
			><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"
				><circle cx="10.5" cy="10.5" r="6.25" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="M15.2 15.2 20.5 20.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg
			><span>Найти коллекцию, фабрику, размер или артикул</span><kbd>/</kbd></button
		>
	</div>

	<div class="overview">
		{#each data.full as s (s.id)}
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
			<article class="card card--sec lift" onclick={(ev) => open(ev, href.section(s.id))}>
				<div class={s.cls}>
					<img class="pic__img" src={file(s.pic.u)} width={s.pic.w} height={s.pic.h} alt={s.alt} decoding="async" />
				</div>
				<div class="card__body">
					<h2><a class="card__link" href={href.section(s.id)}>{s.short}</a></h2>
					<p class="card__brand">{s.brands}</p>
					<div class="card__meta"><span><b>{count(s.id, s.count).split(' ')[0]}</b> {count(s.id, s.count).split(' ')[1]}</span></div>
				</div>
			</article>
		{/each}
		{#if data.soon.length}
			<section class="soon">
				<h2>Скоро в каталоге</h2>
				<p>Каталог собираем заново, по коллекциям фабрик. Эти разделы наполним следующими, а пока их ассортимент можно посмотреть в салоне.</p>
				<ul>
					{#each data.soon as s (s.id)}<li><a href={href.section(s.id)}>{s.name}</a></li>{/each}
				</ul>
			</section>
		{/if}
	</div>
</main>
