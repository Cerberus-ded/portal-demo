<script lang="ts">
	// Акции на главной: название, последний день, условия, что участвует.
	import { isOver, untilText } from '#lib/live.svelte.ts';
	import { goodsOf, goodTitle } from '#lib/goods.ts';
	import { desk, newId } from './desk.svelte.ts';
	import Goods from './Goods.svelte';
	import Sure from './Sure.svelte';
	import type { Good, Promo } from '#lib/types.ts';

	let { sections }: { sections: { id: string; name: string }[] } = $props();

	type Full = Promo & { goods: Good[] };
	const list = $derived((desk.content.promos ?? []).map((p): Full => ({ id: p.id, title: p.title, until: p.until, terms: p.terms, goods: goodsOf(p) })));
	let form = $state<Full | null>(null);
	let busy = $state(false);
	const isNew = $derived(!!form && !list.some((p) => p.id === form!.id));
	/** «Лорд, Пунта 3 и ещё 4» */
	function where(goods: Good[]) {
		const names = goods.map((g) => (g.code || g.brand ? goodTitle(g) : (sections.find((s) => s.id === g.s)?.name ?? g.s)));
		return !names.length ? 'весь каталог' : names.length > 3 ? `${names.slice(0, 2).join(', ')} и ещё ${names.length - 2}` : names.join(', ');
	}

	async function save(ev: SubmitEvent) {
		ev.preventDefault();
		const p = $state.snapshot(form)!;
		busy = true;
		if (await desk.save('promos', isNew ? [p, ...list] : list.map((x) => (x.id === p.id ? p : x)), 'Сохранено, акция уже на главной.')) form = null;
		busy = false;
	}
	function move(i: number, d: number) {
		const next = [...list];
		[next[i], next[i + d]] = [next[i + d], next[i]];
		desk.save('promos', next, '');
	}
</script>

{#if form}
	<form class="order adm__form" onsubmit={save}>
		<h2>{isNew ? 'Новая акция' : 'Изменить акцию'}</h2>
		<div class="order__fields">
			<div class="field field--wide">
				<label for="pr-title">Что предлагаем</label>
				<input type="text" id="pr-title" maxlength="120" required bind:value={form.title} placeholder="Двери Лорд со скидкой 15%" />
			</div>
			<div class="field">
				<label for="pr-until">Последний день</label>
				<input type="date" id="pr-until" bind:value={form.until} />
				<p class="adm__hint">После этого дня акция пропадёт с сайта сама. Пусто: без срока.</p>
			</div>
			<div class="field field--wide">
				<label for="pr-terms">Условия, если нужны</label>
				<textarea id="pr-terms" maxlength="500" bind:value={form.terms} placeholder="Скидка на полотно при заказе от двух дверей"></textarea>
			</div>
			<Goods bind:goods={form.goods} {sections} />
		</div>
		<div class="adm__acts adm__acts--form">
			<button type="submit" class="btn" disabled={busy || !form.title.trim()}>{busy ? 'Сохраняем' : 'Сохранить'}</button>
			<button type="button" class="btn btn--outline" onclick={() => (form = null)}>Отмена</button>
		</div>
	</form>
{/if}

<div class="adm__head">
	<h2>Акции на главной</h2>
	<span>{list.length || ''}</span>
	<button type="button" class="btn btn--mini" onclick={() => (form = { id: newId(), title: '', until: '', terms: '', goods: [] })}>Добавить акцию</button>
</div>
<p class="inbox__note">Первой на главной всегда стоит постоянная акция «Дизайн-проект в подарок при покупке плитки». Ваши акции идут под ней.</p>
{#each list as p, i (p.id)}
	<article class="ticket adm__row">
		<div class="adm__rowtext">
			<b>{p.title}</b>
			<span>{p.until ? untilText(p.until) : 'без срока'} · {where(p.goods)}</span>
			{#if isOver(p)}<span class="adm__hint--bad">Закончилась, на сайте её уже нет</span>{/if}
		</div>
		<div class="adm__acts">
			<button type="button" class="btn btn--outline btn--mini" aria-label="Выше" disabled={i === 0} onclick={() => move(i, -1)}>↑</button>
			<button type="button" class="btn btn--outline btn--mini" aria-label="Ниже" disabled={i === list.length - 1} onclick={() => move(i, 1)}>↓</button>
			<button type="button" class="btn btn--outline btn--mini" onclick={() => (form = { ...p })}>Изменить</button>
			<Sure label="Удалить" act={() => desk.save('promos', list.filter((x) => x.id !== p.id), 'Акция удалена.')} />
		</div>
	</article>
{/each}
<p class="adm__hint">{desk.who('promos')}</p>
