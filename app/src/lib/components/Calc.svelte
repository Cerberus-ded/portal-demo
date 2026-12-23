<script lang="ts">
	// Калькулятор «Сколько нужно» для плитки, полов и обоев. Перенесён из src31/calc.js, сам расчёт в #lib/calc.ts.
	// Введённые размеры помнятся (localStorage «calc»), пока человек листает коллекции: комнату меряют один раз.
	import { onMount } from 'svelte';
	import { nf } from '#lib/text.ts';
	import { FIELDS_OF, calcKind, hasDecor, isLino, meters, num, rolls, rollsOf } from '#lib/calc.ts';
	import type { CalcKind, Field, Values, Where } from '#lib/calc.ts';
	import type { Item } from '#lib/types.ts';

	// use(q, note, where): положить посчитанное в заявку ('form') или в корзину ('cart')
	let { item, use }: { item: Item; use: (q: number, note: string, where: 'form' | 'cart') => void } = $props();

	type Saved = { where: Where; lay?: string; pick?: number } & Partial<Record<Field, string>>;
	const FRESH: Record<CalcKind, Saved> = { tile: { where: 'floor', lay: 'straight' }, poly: { where: 'floor', lay: 'straight' }, roll: { where: 'room' } };
	let all = $state(structuredClone(FRESH));
	onMount(() => {
		try {
			const v = JSON.parse(localStorage.getItem('calc') || 'null');
			if (v && v.tile && v.poly && v.roll) all = v;
		} catch {
			/* размеры не сохранились: начинаем с пустых */
		}
	});
	function save() {
		try {
			localStorage.setItem('calc', JSON.stringify(all));
		} catch {
			/* приватное окно */
		}
	}

	const kind = $derived(calcKind(item)!);
	const st = $derived(all[kind]);
	const lino = $derived(isLino(item));
	const tabs: [Where, string][] = $derived(
		kind === 'tile' ? [['floor', 'Пол'], ['walls', 'Стены'], ['area', 'Знаю площадь']]
		: kind === 'poly' ? (lino ? [['floor', 'Комната']] : [['floor', 'Комната'], ['area', 'Знаю площадь']])
		: [['room', 'Комната'], ['wall', 'Одна стена']]
	);
	const where = $derived(tabs.some(([w]) => w === st.where) ? st.where : tabs[0][0]);
	const LABELS: Record<Field, [string, string]> = $derived({
		len: ['Длина комнаты, м', '4,2'], wid: ['Ширина комнаты, м', '3,1'],
		hgt: [kind === 'roll' ? 'Высота стен, м' : 'Высота облицовки, м', '2,7'],
		gap: ['Двери и окна, м²', 'дверь ≈ 1,6'], area: ['Площадь, м²', '18,5'],
		wall: ['Ширина стены, м', '3,6'], gapw: ['Ширина дверей и окон, м', 'дверь ≈ 0,8'],
		rap: ['Раппорт рисунка, см', 'если есть']
	});
	const lays: [string, string][] = $derived([
		['straight', `Прямая, запас ${kind === 'tile' ? 10 : 7}%`],
		['diag', (kind === 'tile' ? 'По диагонали' : 'Ёлочкой или по диагонали') + ', запас 15%']
	]);
	const sizes = $derived(rollsOf(item));
	const pick = $derived(Math.min(st.pick || 0, Math.max(0, sizes.length - 1)));

	const wrong = (k: Field) => {
		const raw = (st[k] || '').trim(), n = num(raw);
		return raw !== '' && (n === null || n > (k === 'area' ? 5000 : k === 'rap' ? 200 : 100));
	};
	const res = $derived.by(() => {
		const fields = FIELDS_OF[where], v: Values = {};
		if (fields.some(wrong)) return { err: 'Введите размеры числами, например 3,5.' };
		for (const k of fields) v[k] = num(st[k]);
		return kind === 'roll' ? rolls(sizes[pick], where, v) : meters(item, where, v, st.lay === 'diag');
	});
	const ok = $derived(res && 'qty' in res ? res : null);

	let added = $state(false);
	function toCart() {
		if (!ok) return;
		use(ok.qty, ok.note, 'cart');
		added = true;
		setTimeout(() => (added = false), 1400);
	}
	const note = $derived(
		kind === 'roll' ? 'Возьмите ещё один рулон в запас из той же партии: у разных партий может отличаться оттенок. Если у рисунка большой раппорт, менеджер пересчитает.'
		: lino ? 'Линолеум отрезают от рулона: менеджер подберёт ширину, чтобы пол лёг без шва.'
		: kind === 'poly' ? 'Ламинат и кварцвинил продают упаковками: сколько метров в упаковке, скажет менеджер, и количество округлят до целых упаковок.'
		: 'Сколько плиток в коробке, скажет менеджер, и количество округлят до целых коробок. Берите плитку из одной партии: из другой она может отличаться тоном.' +
			(hasDecor(item) ? ' Декор и бордюр считают штуками: напишите в комментарии, сколько нужно.' : '')
	);
</script>

<section class="calc" aria-labelledby="calc-h">
	<div class="variants__head">
		<h2 id="calc-h">Сколько нужно</h2>
		<span class="count">{kind === 'roll' ? 'в рулонах' : lino ? 'в м²' : 'в м², с запасом'}</span>
	</div>
	{#if tabs.length > 1}
		<div class="modes calc__where" role="group" aria-label="Что считаем">
			{#each tabs as [w, label] (w)}
				<button type="button" data-w={w} aria-pressed={w === where} onclick={() => { st.where = w; save(); }}>{label}</button>
			{/each}
		</div>
	{/if}
	<div class="calc__fields">
		{#each FIELDS_OF[where] as k (k)}
			<div class="field">
				<label for={'calc-' + k}>{LABELS[k][0]}</label>
				<input type="text" inputmode="decimal" autocomplete="off" id={'calc-' + k} placeholder={LABELS[k][1]} value={st[k] || ''}
					aria-invalid={wrong(k) ? 'true' : undefined} oninput={(ev) => { st[k] = ev.currentTarget.value; save(); }} />
			</div>
		{/each}
		<!-- у коллекции несколько размеров рулона: выбирают здесь -->
		{#if kind === 'roll' && sizes.length > 1}
			<div class="field">
				<label for="calc-roll">Рулон</label>
				<select id="calc-roll" value={String(pick)} onchange={(ev) => { st.pick = Number(ev.currentTarget.value); save(); }}>
					{#each sizes as r, i (i)}<option value={String(i)}>{nf(r[0])} × {nf(r[1])} м</option>{/each}
				</select>
			</div>
		{/if}
	</div>
	{#if kind !== 'roll' && !lino}
		<fieldset class="field calc__lay">
			<legend>Укладка</legend>
			<div class="via">
				{#each lays as [v, label] (v)}
					<label><input type="radio" name="calc-lay" value={v} checked={(st.lay || 'straight') === v} onchange={() => { st.lay = v; save(); }} />{label}</label>
				{/each}
			</div>
		</fieldset>
	{/if}
	<div class="calc__out" aria-live="polite" data-fresh={ok ? '1' : undefined}>
		{#if !res}
			<p class="calc__wait">Введите размеры: количество появится здесь сразу.</p>
		{:else if 'err' in res}
			<p class="calc__err">{res.err}</p>
		{:else}
			<p class="calc__big"><b>{res.big}</b>{#if res.sub}<span>{res.sub}</span>{/if}</p>
			<p class="calc__how">{res.how}</p>
		{/if}
	</div>
	<div class="calc__act">
		<button type="button" class="btn" disabled={!ok} onclick={() => ok && use(ok.qty, ok.note, 'form')}>{ok ? 'Добавить в заявку: ' + ok.big : 'Добавить в заявку'}</button>
		<button type="button" class="btn btn--outline" disabled={!ok} onclick={toCart}>{added ? 'Добавлено' : 'В корзину'}</button>
	</div>
	<p class="calc__note">{note}</p>
</section>
