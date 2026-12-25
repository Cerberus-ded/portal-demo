<script lang="ts">
	// Что участвует в акции: сколько угодно разделов, брендов, коллекций и отдельных моделей. Искать можно по названию,
	// бренду и артикулу (тот же поиск, что на сайте) или выбрать раздел и бренд и листать список.
	import { onMount } from 'svelte';
	import { file } from '#lib';
	import { goodKey, goodTitle } from '#lib/goods.ts';
	import { units } from '#lib/kinds.ts';
	import { picOf, type Found, type SeekData, type SeekItem } from '#lib/seek/data.ts';
	import { createSeek } from '#lib/seek/seek.js';
	import { brandCount, collections } from '#lib/text.ts';
	import type { Good } from '#lib/types.ts';
	import { catalog } from './catalog.ts';
	import { desk } from './desk.svelte.ts';

	let { goods = $bindable(), sections }: { goods: Good[]; sections: { id: string; name: string }[] } = $props();

	const MAX = 60, STEP = 20;
	type Row = { good: Good; sub: string; it?: SeekItem };
	let all = $state.raw<SeekData | null>(null);
	let finder: { find: (q: string) => Found | null } | undefined;
	let failed = $state(false);
	let q = $state(''), sec = $state(''), brand = $state(''), limit = $state(STEP);
	/** коллекция, у которой раскрыт список моделей */
	let open = $state('');

	onMount(load);
	function load() {
		failed = false;
		catalog().then(
			(d) => {
				// скрытые коллекции на сайте не видны, в акцию их не добавить
				const off = new Set((desk.content.hidden ?? []).map((x) => x.code));
				const seen = { ...d, items: d.items.filter((x) => !off.has(x.code)) };
				finder = createSeek({ data: seen, cuts: true }) as { find: (q: string) => Found | null };
				all = seen;
			},
			() => (failed = true)
		);
	}

	const secName = (id: string) => sections.find((s) => s.id === id)?.name ?? id;
	const inSec = (id: string) => (all?.items ?? []).filter((x) => x.s === id);
	const brandsIn = (id: string) => {
		const own = all?.sections.find((s) => s.id === id)?.brands ?? [];
		return own.length ? own.slice().sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' })) : [...new Set(inSec(id).map((x) => x.brand))];
	};
	const brands = $derived(sec ? brandsIn(sec) : []);

	function secRow(id: string): Row {
		const n = inSec(id).length;
		return { good: { s: id, name: secName(id) }, sub: 'весь раздел, ' + (n ? collections(n) : brandCount(brandsIn(id).length)) };
	}
	function brandRow(id: string, name: string): Row {
		const n = inSec(id).filter((x) => x.brand === name).length;
		return { good: { s: id, brand: name }, sub: `${secName(id)} · весь бренд` + (n ? ', ' + collections(n) : '') };
	}
	const collGood = (it: SeekItem): Good => ({ s: it.s, brand: it.brand, name: it.name, code: it.code, slug: it.slug, pic: picOf(it) });
	const modelGood = (it: SeekItem, vi: number): Good => ({ ...collGood(it), v: it.vars[vi].code, model: it.vars[vi].name, pic: picOf(it, vi) });
	const modelCount = (it: SeekItem) => it.vars.length + ' ' + units({ s: it.s, flat: it.s === 'poly' ? 1 : 0 }, it.vars.length);
	const itemRow = (it: SeekItem, vi = -1): Row =>
		vi < 0 ? { it, good: collGood(it), sub: `${it.brand} · вся коллекция, ${modelCount(it)}` } : { it, good: modelGood(it, vi), sub: `${it.brand}, ${it.name}` };

	const rows = $derived.by<Row[]>(() => {
		if (!all) return [];
		if (q.trim().length < 2) {
			if (!sec) return [];
			if (brand) return [brandRow(sec, brand), ...inSec(sec).filter((x) => x.brand === brand).map((x) => itemRow(x))];
			return [secRow(sec), ...brands.map((b) => brandRow(sec, b)), ...inSec(sec).map((x) => itemRow(x))];
		}
		const r = finder?.find(q);
		if (!r) return [];
		const places = r.cuts.flatMap((c) => {
			const names = [...(c.pick.brand ?? []), ...(c.own ?? [])];
			return names.length ? names.map((b) => brandRow(c.sec.id, b)) : c.keys.length ? [] : [secRow(c.sec.id)];
		});
		return [...places, ...r.hits.map((h) => itemRow(h.e.it, h.vi))].filter((x) => (!sec || x.good.s === sec) && (!brand || x.good.brand === brand));
	});
	const chosen = $derived(new Set(goods.map(goodKey)));
	const codes = $derived(new Map((all?.items ?? []).map((x) => [x.code, x])));
	/** сняли с каталога или скрыли уже после того, как добавили в акцию */
	const gone = (g: Good) => !!all && !!g.code && (!codes.has(g.code) || (!!g.v && !codes.get(g.code)!.vars.some((v) => v.code === g.v)));
	const about = (g: Good) => (!g.code ? (g.brand ? secName(g.s) + ' · весь бренд' : 'весь раздел') : g.v ? `${g.brand}, ${g.name}` : g.brand + ' · вся коллекция');

	function toggle(g: Good) {
		const k = goodKey(g);
		if (chosen.has(k)) goods = goods.filter((x) => goodKey(x) !== k);
		else if (goods.length < MAX) goods = [...goods, g];
	}
	function reset() {
		limit = STEP;
		open = '';
	}
</script>

{#snippet pic(u?: string)}
	{#if u}<div class="adm__thumb goods__pic"><img src={file(u)} alt="" loading="lazy" decoding="async" /></div>{/if}
{/snippet}

<fieldset class="field field--wide goods">
	<legend>Что участвует в акции</legend>
	<div class="goods__find">
		<div class="field field--wide">
			<label for="gd-q">Найти товар или бренд</label>
			<!-- Enter в поиске не должен сохранить акцию -->
			<input type="text" id="gd-q" autocomplete="off" enterkeyhint="search" bind:value={q} oninput={reset} onkeydown={(e) => e.key === 'Enter' && e.preventDefault()} placeholder="Лорд Пунта или артикул" />
		</div>
		<div class="field">
			<label for="gd-sec">Раздел</label>
			<select id="gd-sec" bind:value={sec} onchange={() => { brand = ''; reset(); }}>
				<option value="">Все разделы</option>
				{#each sections as s (s.id)}<option value={s.id}>{s.name}</option>{/each}
			</select>
		</div>
		<div class="field">
			<label for="gd-brand">Бренд</label>
			<select id="gd-brand" bind:value={brand} onchange={reset} disabled={!brands.length}>
				<option value="">Все бренды</option>
				{#each brands as b (b)}<option value={b}>{b}</option>{/each}
			</select>
		</div>
	</div>

	{#if failed}
		<p class="adm__hint adm__hint--bad" role="alert">Список каталога не загрузился. <button type="button" class="btn btn--outline btn--mini" onclick={load}>Попробовать ещё раз</button></p>
	{:else if !all}
		<p class="adm__hint">Загружаем список каталога.</p>
	{:else if goods.length >= MAX}
		<p class="adm__hint adm__hint--bad">В одной акции не больше {MAX} строк. Чтобы не добавлять по одной, выберите бренд или раздел целиком.</p>
	{:else if q.trim().length > 1 && !rows.length}
		<p class="adm__hint" role="status">Ничего не нашлось{sec ? ' в этом разделе' : ''}. Попробуйте одно слово из названия.</p>
	{/if}

	{#if rows.length}
		<ul class="goods__list goods__list--found" aria-label="Что нашлось">
			{#each rows.slice(0, limit) as r (goodKey(r.good))}
				{const on = $derived(chosen.has(goodKey(r.good)))}
				<li>
					<div class="goods__row">
						{@render pic(r.good.pic)}
						<div class="adm__rowtext"><b>{goodTitle(r.good)}</b><span>{r.sub}</span></div>
						<div class="adm__acts">
							{#if r.it && r.it.vars.length > 1}
								<button type="button" class="btn btn--outline btn--mini" aria-expanded={open === r.it.code} onclick={() => (open = open === r.it!.code ? '' : r.it!.code)}>Выбрать модель</button>
							{/if}
							<button type="button" class={['btn btn--mini', { 'btn--outline': on }]} disabled={!on && goods.length >= MAX} aria-label={`${on ? 'Убрать' : 'Добавить'}: ${goodTitle(r.good)}`} onclick={() => toggle(r.good)}>{on ? 'Убрать' : 'Добавить'}</button>
						</div>
					</div>
					{#if r.it && open === r.it.code}
						<div class="goods__models" role="group" aria-label={`${r.it.name}: модели`}>
							{#if r.good.v}
								<!-- нашлась одна модель: здесь же можно взять коллекцию целиком -->
								{const c = $derived(collGood(r.it))}
								<button type="button" aria-pressed={chosen.has(goodKey(c))} disabled={!chosen.has(goodKey(c)) && goods.length >= MAX} onclick={() => toggle(c)}>
									{@render pic(c.pic)}<span>Вся коллекция</span>
								</button>
							{/if}
							{#each r.it.vars as v, vi (v.code)}
								{const g = $derived(modelGood(r.it, vi))}
								<button type="button" aria-pressed={chosen.has(goodKey(g))} disabled={!chosen.has(goodKey(g)) && goods.length >= MAX} onclick={() => toggle(g)}>
									{@render pic(g.pic)}<span>{v.name}</span>
								</button>
							{/each}
						</div>
					{/if}
				</li>
			{/each}
			{#if rows.length > limit}<li class="goods__row"><button type="button" class="btn btn--outline btn--mini" onclick={() => (limit += STEP)}>Показать ещё, осталось {rows.length - limit}</button></li>{/if}
		</ul>
	{/if}
	<!-- выбранное ниже поиска: иначе после каждого «Добавить» список под пальцем сдвигался бы -->
	{#if goods.length}
		<p class="adm__label goods__count" role="status">Уже в акции: {goods.length}</p>
		<ul class="goods__list" aria-label="Уже в акции">
			{#each goods as g (goodKey(g))}
				<li class="goods__row">
					{@render pic(g.pic)}
					<div class="adm__rowtext">
						<b>{g.code || g.brand ? goodTitle(g) : secName(g.s)}</b><span>{about(g)}</span>
						{#if gone(g)}<span class="adm__hint--bad">На сайте этого больше нет, уберите из акции</span>{/if}
					</div>
					<button type="button" class="btn btn--outline btn--mini" aria-label={`Убрать из акции: ${goodTitle(g)}`} onclick={() => toggle(g)}>Убрать</button>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="adm__hint">Пока ничего не выбрано: акция ведёт во весь каталог.</p>
	{/if}
</fieldset>
