<script lang="ts">
	import '@fontsource/cormorant-garamond/400.css';
	import '@fontsource/cormorant-garamond/500.css';
	import '@fontsource/cormorant-garamond/500-italic.css';
	import '@fontsource/cormorant-garamond/600.css';
	import '@fontsource-variable/manrope';
	import '#lib/styles/generated/base.css';
	import '#lib/styles/generated/home.css';
	import '#lib/styles/generated/catalog.css';
	import '#lib/styles/app.css';
	import favicon from '#lib/assets/favicon.svg';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { href, file } from '#lib';
	import { INDEXING, PRIVATE, SALON } from '#lib/site.ts';
	import { live } from '#lib/live.svelte.ts';
	import { cookies } from '#lib/cookies.svelte.ts';
	import { createSeek } from '#lib/seek/seek.js';
	import Topbar from '#lib/components/Topbar.svelte';
	import Foot from '#lib/components/Foot.svelte';
	import CookieBar from '#lib/components/CookieBar.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// правила главной и каталога из демо действуют каждое под своим классом (scripts/styles.mjs)
	const pg = $derived(page.route.id === '/' ? 'pg-home' : 'pg-cat');
	// админка: ни меню каталога, ни cookie и Метрики, на её экранах имена и телефоны покупателей
	const admin = $derived(page.route.id === '/admin');
	const nav = $derived(data.nav && live.nav(data.nav));
	const hidden = $derived(!INDEXING || !!page.error || PRIVATE.includes(page.route.id || ''));

	type SeekItem = { s: string; slug: string; dir: string; cover?: number; c?: string; vars: { code: string; t?: string }[] };
	// фото строки поиска: найденная модель, а у коллекции её картинка (интерьер, обложка каталога) или модель с обложки
	function thumb(it: SeekItem, vi: number) {
		if (vi < 0 && it.c) return file(it.c);
		const v = it.vars[vi >= 0 ? vi : it.cover || 0];
		return file(v.t || `foto/${it.dir}/s/${v.code}.webp`);
	}
	const query = (pick: Record<string, string[]>) =>
		'?' + Object.entries(pick).flatMap(([k, v]) => v.map((x) => encodeURIComponent(k) + '=' + encodeURIComponent(x))).join('&');

	onMount(() => {
		live.load();
		if (admin) return;
		cookies.start(data.metrika);
		// поиск: окно из демо-версии, данные static/seek.json грузятся при первом открытии
		createSeek({
			load: async () => {
				const [r] = await Promise.all([fetch(file('seek.json')), live.load()]);
				if (!r.ok) throw new Error('seek ' + r.status);
				const d = await r.json();
				return { ...d, items: live.shown(d.items) };
			},
			home: href.catalog(),
			cuts: true,
			thumb,
			href: (it: SeekItem, vi: number) => href.item(it.s, it.slug, vi > 0 ? '?m=' + vi : ''),
			sectionHref: (id: string) => href.section(id),
			pick: (it: SeekItem, vi: number) => goto(href.item(it.s, it.slug, vi > 0 ? '?m=' + vi : '')),
			cut: (id: string, pick: Record<string, string[]>) => goto(href.section(id, query(pick)))
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	{#if hidden}<meta name="robots" content="noindex, nofollow" />{/if}
</svelte:head>

<div class={pg}>
	{#if admin}
		{@render children()}
	{:else if nav}
		<Topbar {nav} total={data.total - (live.site?.hidden.length ?? 0)} />
		{@render children()}
		<Foot {nav} legal={data.legal} onCookies={() => (cookies.shown = true)} />
	{:else}
		<!-- 404.html: хостинг отдаёт её на любой ненайденный адрес, данных разделов в ней нет, поэтому шапка простая -->
		<header class="container losthead">
			<a class="brand" href={href.home()}><b>{SALON.name}</b><span>{SALON.tagline}, {SALON.city}</span></a>
			<a href={live.tel}>{live.phone}</a>
		</header>
		{@render children()}
	{/if}
	{#if !admin}<CookieBar />{/if}
</div>
