<script lang="ts">
	// Телефон, часы работы, объявление о графике и ссылка на Макс: меняются сразу на всех страницах.
	import { hourRows } from '#lib/live.svelte.ts';
	import { phoneNice } from '#lib/text.ts';
	import { contactsNow, desk } from './desk.svelte.ts';
	import type { Contacts, Hours } from '#lib/types.ts';

	type Day = 'week' | 'sat' | 'sun';
	const DAYS: [Day, string][] = [['week', 'Будни'], ['sat', 'Суббота'], ['sun', 'Воскресенье']];
	const fill = (c: Contacts) => ({
		phone: phoneNice(c.phone), max: c.max, note: c.note,
		days: Object.fromEntries(DAYS.map(([k]) => [k, { on: !!c[k], from: c[k]?.[0] ?? '10:00', to: c[k]?.[1] ?? '16:00' }])) as Record<Day, { on: boolean; from: string; to: string }>
	});
	let f = $state(fill(contactsNow()));
	let busy = $state(false);
	const hours = (k: Day): Hours => (f.days[k].on ? [f.days[k].from, f.days[k].to] : null);
	const seen = $derived(hourRows({ week: hours('week'), sat: hours('sat'), sun: hours('sun') }).map((r) => r.join(' ')).join(', '));

	async function save(ev: SubmitEvent) {
		ev.preventDefault();
		busy = true;
		const value = { phone: f.phone, max: f.max.trim(), note: f.note, week: hours('week'), sat: hours('sat'), sun: hours('sun') };
		if (await desk.save('contacts', value, 'Сохранено. Телефон и часы поменялись на всех страницах.')) f = fill(contactsNow());
		busy = false;
	}
</script>

<form class="order adm__form" onsubmit={save}>
	<h2>Телефон и часы работы</h2>
	<div class="order__fields">
		<div class="field">
			<label for="ct-phone">Телефон</label>
			<input type="tel" id="ct-phone" required bind:value={f.phone} onblur={() => (f.phone = phoneNice(f.phone))} />
		</div>
		<div class="field">
			<label for="ct-max">Ссылка на Макс</label>
			<input type="text" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" id="ct-max" bind:value={f.max} placeholder="https://max.ru/…" />
		</div>
		<div class="field field--wide adm__days">
			{#each DAYS as [k, name] (k)}
				<div class="adm__day">
					<label class="adm__check"><input type="checkbox" bind:checked={f.days[k].on} /> {name}</label>
					{#if f.days[k].on}
						<span class="adm__time">
							<input type="time" aria-label={name + ', открываемся'} required bind:value={f.days[k].from} />
							<span>до</span>
							<input type="time" aria-label={name + ', закрываемся'} required bind:value={f.days[k].to} />
						</span>
					{:else}<span class="adm__time">{k === 'week' ? 'выходные' : 'выходной'}</span>{/if}
				</div>
			{/each}
			<p class="adm__hint">На сайте: {seen}</p>
		</div>
		<div class="field field--wide">
			<label for="ct-note">Объявление о графике</label>
			<input type="text" id="ct-note" maxlength="160" bind:value={f.note} placeholder="31 декабря работаем до 15:00" />
			<p class="adm__hint">Видно рядом с часами работы. Праздники прошли: сотрите текст и сохраните.</p>
		</div>
	</div>
	<div class="adm__acts adm__acts--form">
		<button type="submit" class="btn" disabled={busy}>{busy ? 'Сохраняем' : 'Сохранить'}</button>
	</div>
</form>
<p class="adm__hint">{desk.who('contacts')}</p>
