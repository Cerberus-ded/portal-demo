<script lang="ts">
	// Раздел из брендов (сантехника): все бренды сеткой логотипов, ниже они же по категориям. Перенесено из r31/cat.js (renderBrands).
	import { file } from '#lib';
	import { live } from '#lib/live.svelte.ts';
	import { brandCount } from '#lib/text.ts';
	import type { Brand, Sant } from '#lib/types.ts';

	let { sant }: { sant: Sant } = $props();
	const all = $derived(sant.brands.slice().sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' })));
	const cats = $derived(sant.cats.map((c) => ({ ...c, list: all.filter((b) => b.cats.includes(c.id)) })).filter((c) => c.list.length));
	let blocks: Record<string, HTMLElement> = $state({});
</script>

{#snippet grid(list: Brand[])}
	<ul class="brands__grid">
		{#each list as b (b.id)}
			<li class="brands__item" title={b.name}>
				{#if b.logo}<img src={file(`photos/brands/${b.id}.webp`)} alt={b.name} width={b.logo[0]} height={b.logo[1]} loading="lazy" decoding="async" />
				{:else}<span>{b.name}</span>{/if}
			</li>
		{/each}
	</ul>
{/snippet}

<div class="brands">
	<section class="brands__sec">
		<div class="grid__group"><h2>Все бренды</h2><span>{brandCount(all.length)}</span></div>
		{@render grid(all)}
	</section>
	<div class="brands__jump" role="group" aria-label="Перейти к категории">
		{#each cats as c (c.id)}
			<button type="button" class="chip" onclick={() => blocks[c.id].scrollIntoView({ block: 'start' })}><b>{c.name}</b><i>{c.list.length}</i></button>
		{/each}
	</div>
	{#each cats as c (c.id)}
		<section class="brands__sec" bind:this={blocks[c.id]}>
			<div class="grid__group"><h2>{c.name}</h2><span>{brandCount(c.list.length)}</span></div>
			{@render grid(c.list)}
		</section>
	{/each}
	<div class="brands__ask">
		<p>Назовите менеджеру бренд и что нужно, он подберёт модели и скажет цену и срок.</p>
		<a class="btn" href={live.tel}>Позвонить в салон</a>
	</div>
</div>
