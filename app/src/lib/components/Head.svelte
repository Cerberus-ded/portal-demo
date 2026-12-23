<script lang="ts">
	// Заголовок страницы, описание для поисковиков и превью ссылки (Open Graph).
	// Картинке превью нужен полный адрес, поэтому она есть, только когда при сборке назван адрес сайта (SITE_URL).
	import { page } from '$app/state';
	import { file } from '#lib';

	let { title, description, og = title }: { title: string; description?: string; og?: string } = $props();
	const site = $derived(page.data.site as string);
	// обрезаем описание коллекции по слову
	const text = $derived(description && description.length > 220 ? description.slice(0, 220).replace(/\s+\S*$/, '') + '…' : description);
</script>

<svelte:head>
	<title>{title}</title>
	{#if text}<meta name="description" content={text} />{/if}
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Портал, отделочные материалы" />
	<meta property="og:locale" content="ru_RU" />
	<meta property="og:title" content={og} />
	{#if text}<meta property="og:description" content={text} />{/if}
	{#if site}
		<link rel="canonical" href={site + page.url.pathname} />
		<meta property="og:url" content={site + page.url.pathname} />
		<meta property="og:image" content={site + file('photos/og-portal-1200.jpg')} />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
		<meta name="twitter:card" content="summary_large_image" />
	{/if}
</svelte:head>
