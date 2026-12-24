<script lang="ts">
	// Фотоотчёты главной: свои объекты салона (встают первыми) и собранные с сайтом из группы ВКонтакте, их можно скрыть.
	import { file } from '#lib';
	import { plural } from '#lib/text.ts';
	import { desk, newId } from './desk.svelte.ts';
	import { upload } from './photo.ts';
	import Sure from './Sure.svelte';
	import type { Report } from '#lib/types.ts';

	let { built }: { built: Report[] } = $props();

	const MAX = 20, STEP = 12;
	const own = $derived(desk.content.reports ?? []);
	const off = $derived(new Set(desk.content.hiddenReports ?? []));
	let form = $state<Report | null>(null);
	let busy = $state('');
	let open = $state(STEP);
	const isNew = $derived(!!form && !own.some((r) => r.id === form!.id));
	const count = (r: Report) => `${r.photos.length} фото`;

	async function add(ev: Event) {
		const input = ev.currentTarget as HTMLInputElement;
		const files = [...(input.files ?? [])].slice(0, MAX - (form?.photos.length ?? 0));
		input.value = '';
		await desk.run(async () => {
			for (const [i, f] of files.entries()) {
				busy = files.length > 1 ? `Загружаем ${i + 1} из ${files.length}` : 'Загружаем фото';
				const p = await upload(f);
				form?.photos.push(p);
			}
		});
		busy = '';
	}
	async function save(ev: SubmitEvent) {
		ev.preventDefault();
		const r = $state.snapshot(form)!;
		busy = 'Сохраняем';
		if (await desk.save('reports', isNew ? [r, ...own] : own.map((x) => (x.id === r.id ? r : x)), 'Сохранено, объект уже на главной.')) form = null;
		busy = '';
	}
	function shift(k: number, d: number) {
		const p = form!.photos;
		[p[k], p[k + d]] = [p[k + d], p[k]];
	}
	const toggle = (id: string) => desk.save('hiddenReports', off.has(id) ? [...off].filter((x) => x !== id) : [...off, id], off.has(id) ? 'Объект снова на сайте.' : 'Объект скрыт.');
</script>

{#if form}
	<form class="order adm__form" onsubmit={save}>
		<h2>{isNew ? 'Новый объект' : 'Изменить объект'}</h2>
		<p class="adm__hint">Фото одного объекта, до {MAX}. Первое встанет крупнее остальных.</p>
		{#if form.photos.length}
			<div class="adm__strip">
				{#each form.photos as p, k (p.s)}
					<figure class="adm__pic">
						<img src={file(p.s)} alt={'Фото ' + (k + 1)} />
						<div class="adm__picacts">
							<button type="button" class="btn btn--outline btn--mini" aria-label="Раньше" disabled={k === 0} onclick={() => shift(k, -1)}>←</button>
							<button type="button" class="btn btn--outline btn--mini" aria-label="Позже" disabled={k === form.photos.length - 1} onclick={() => shift(k, 1)}>→</button>
							<button type="button" class="btn btn--outline btn--mini" aria-label={'Убрать фото ' + (k + 1)} onclick={() => form!.photos.splice(k, 1)}>×</button>
						</div>
					</figure>
				{/each}
			</div>
		{/if}
		<div class="adm__acts adm__acts--form">
			<label class={['btn', 'btn--outline', 'adm__file', { 'adm__file--off': busy || form.photos.length >= MAX }]}>
				{form.photos.length ? 'Добавить ещё фото' : 'Выбрать фото'}
				<input type="file" accept="image/*" multiple disabled={!!busy || form.photos.length >= MAX} onchange={add} />
			</label>
			<button type="submit" class="btn" disabled={!!busy || !form.photos.length}>{busy || 'Сохранить'}</button>
			<button type="button" class="btn btn--outline" onclick={() => (form = null)}>Отмена</button>
		</div>
	</form>
{/if}

<div class="adm__head">
	<h2>Добавленные салоном</h2>
	<span>{own.length || ''}</span>
	<button type="button" class="btn btn--mini" onclick={() => (form = { id: newId(), photos: [] })}>Добавить объект</button>
</div>
{#if !own.length}<p class="inbox__note">Здесь появятся объекты, которые вы добавите сами. На главной они встают первыми.</p>{/if}
{#each own as r (r.id)}
	<article class="ticket adm__row">
		<div class="adm__thumb"><img src={file(r.photos[0].s)} alt="" loading="lazy" decoding="async" /></div>
		<div class="adm__rowtext"><b>{count(r)}</b></div>
		<div class="adm__acts">
			<button type="button" class="btn btn--outline btn--mini" onclick={() => (form = structuredClone(r))}>Изменить</button>
			<Sure label="Удалить" act={() => desk.save('reports', own.filter((x) => x.id !== r.id), 'Объект удалён.')} />
		</div>
	</article>
{/each}

<div class="adm__head">
	<h2>Из группы ВКонтакте</h2>
	<span>{built.length} {plural(built.length, 'объект', 'объекта', 'объектов')}{off.size ? `, скрыто ${off.size}` : ''}</span>
</div>
<div class="adm__tiles">
	{#each built.slice(0, open) as r (r.id)}
		<figure class="adm__pic" data-off={off.has(r.id) || undefined}>
			<img src={file(r.photos[0].s)} alt={'Объект, ' + count(r)} loading="lazy" decoding="async" />
			<button type="button" class="btn btn--outline btn--mini" onclick={() => toggle(r.id)}>{off.has(r.id) ? 'Вернуть' : 'Скрыть'}</button>
		</figure>
	{/each}
</div>
{#if built.length > open}<p><button type="button" class="btn btn--outline" onclick={() => (open += STEP)}>Показать ещё {Math.min(STEP, built.length - open)}</button></p>{/if}
