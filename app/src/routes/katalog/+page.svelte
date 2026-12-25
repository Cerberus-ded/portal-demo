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
	const count = (ids: string[], was: string) => {
		const gone = ids.reduce((n, id) => n + live.hiddenIn(id), 0);
		return gone ? collections(parseInt(was) - gone) : was;
	};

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
			: path === '3d-proekt' ? href.project()
			: path === 'korzina' ? href.cart()
			: path === 'zayavki' ? href.desk()
			: !sec ? null
			: path === sec.id ? href.section(sec.id, q)
			: href.item(sec.id, path.slice(sec.id.length + 1).toLowerCase());
		if (to) goto(to, { replaceState: true });
	});
</script>

<Head title="Каталог салона «Портал», Димитровград: двери, плитка, полы, обои, сантехника" og="Каталог салона «Портал», Димитровград"
	description="Межкомнатные и входные двери, ламинат, SPC и ПВХ-плитка в салоне «Портал», Димитровград: Лорд, Андора, Торекс, Мастино, Таркетт, Кастамону и другие фабрики. Каждая коллекция целиком, все модели и декоры. Цену и наличие называет менеджер." />

<main class="container">
	<Crumbs trail={[['Каталог']]} />
	<div class="pagehead">
		<h1>Каталог</h1>
		<button type="button" class="seekfield" data-seek
			><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"
				><circle cx="10.5" cy="10.5" r="6.25" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="M15.2 15.2 20.5 20.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg
			><span>Найти коллекцию, фабрику, размер или артикул</span><kbd>/</kbd></button
		>
	</div>

	<div class="overview">
		<div class="rooms">
			{#each data.full as s (s.id)}
				<a class="room mat lift" href={href.section(s.id)}>
					<figure class="mat__fig"><img src={file(`photos/k-${s.pic}-640.webp`)} width="640" height="800" alt={s.alt} decoding="async" /></figure>
					<span class="room__body">
						<span class="room__name">{s.short}</span>
						<span class="room__fig"><b>{count(s.ids, s.count).split(' ')[0]}</b><span>{count(s.ids, s.count).split(' ')[1]}</span></span>
					</span>
				</a>
			{/each}
		</div>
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
