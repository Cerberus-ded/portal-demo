<script lang="ts">
	// Скрыть коллекцию, которую сняли с производства: она пропадает из каталога и поиска, вернуть можно в любой момент.
	import { file, href } from '#lib';
	import { desk } from './desk.svelte.ts';

	type Row = { s: string; brand: string; name: string; code: string; slug: string };
	let { sections }: { sections: { id: string; name: string }[] } = $props();

	let all = $state.raw<Row[]>([]);
	let q = $state('');
	const hidden = $derived(desk.content.hidden ?? []);
	const off = $derived(new Set(hidden.map((x) => x.code)));
	const norm = (t: string) => t.toLowerCase().replace(/ё/g, 'е');
	const secName = (id: string) => sections.find((s) => s.id === id)?.name ?? id;
	const found = $derived.by(() => {
		const words = norm(q).split(/\s+/).filter(Boolean);
		return words.join('').length < 2 ? [] : all.filter((x) => !off.has(x.code) && words.every((w) => norm(`${x.brand} ${x.name} ${x.code}`).includes(w)));
	});
	const LIMIT = 30;

	// список коллекций большой, поэтому грузим его, только когда начали искать
	let asked = false;
	function load() {
		if (asked) return;
		asked = true;
		desk.run(async () => {
			const r = await fetch(file('seek.json')).catch(() => null);
			if (!r?.ok) {
				asked = false;
				throw new Error('Список коллекций не загрузился. Проверьте интернет и нажмите на поиск ещё раз.');
			}
			all = (await r.json()).items;
		});
	}
	const hide = (x: Row) => desk.save('hidden', [{ s: x.s, code: x.code, brand: x.brand, name: x.name }, ...hidden], `Скрыта: ${x.brand}, ${x.name}.`);
	const back = (code: string, name: string) => desk.save('hidden', hidden.filter((x) => x.code !== code), `Снова в каталоге: ${name}.`);
</script>

<div class="adm__head"><h2>Скрыть коллекцию</h2></div>
<div class="field">
	<label for="hd-q">Найдите коллекцию по названию или фабрике</label>
	<input type="text" id="hd-q" autocomplete="off" bind:value={q} onfocus={load} oninput={load} placeholder="Лорд Неаполь" />
</div>
{#if q.trim().length > 1 && all.length && !found.length}<p class="inbox__note">Ничего не нашлось. Попробуйте одно слово из названия.</p>{/if}
{#each found.slice(0, LIMIT) as x (x.code)}
	<article class="ticket adm__row">
		<div class="adm__rowtext">
			<b>{x.brand}, {x.name}</b>
			<span>{secName(x.s)} · <a href={href.item(x.s, x.slug)} target="_blank" rel="noopener">открыть на сайте</a></span>
		</div>
		<div class="adm__acts"><button type="button" class="btn btn--outline btn--mini" onclick={() => hide(x)}>Скрыть</button></div>
	</article>
{/each}
{#if found.length > LIMIT}<p class="adm__hint">Показаны первые {LIMIT} из {found.length}: уточните запрос.</p>{/if}

<div class="adm__head"><h2>Скрытые</h2><span>{hidden.length || ''}</span></div>
{#if !hidden.length}<p class="inbox__note">Скрытых коллекций нет, на сайте виден весь каталог.</p>{/if}
{#each hidden as x (x.code)}
	<article class="ticket adm__row">
		<div class="adm__rowtext"><b>{x.brand}, {x.name}</b><span>{secName(x.s)}</span></div>
		<div class="adm__acts"><button type="button" class="btn btn--outline btn--mini" onclick={() => back(x.code, x.name)}>Вернуть на сайт</button></div>
	</article>
{/each}
<p class="adm__hint">{desk.who('hidden')}</p>
