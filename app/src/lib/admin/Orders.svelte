<script lang="ts">
	// Заявки покупателей: статус, удаление, куда приходят письма и включён ли приём заявок.
	import { onMount } from 'svelte';
	import { call } from '#lib/api.ts';
	import { STATUS } from '#lib/orders.ts';
	import { lineText, phoneDigits, plural, viaText } from '#lib/text.ts';
	import { desk, when } from './desk.svelte.ts';
	import Sure from './Sure.svelte';
	import type { Order } from '#lib/types.ts';

	let { holes }: { holes: string[] } = $props();

	let only = $state('');
	const list = $derived(desk.orders.filter((o) => !only || (o.status || 'new') === only));
	const cfg = $derived(desk.content.orders);
	let setup = $state(false),
		busy = $state(false),
		mail = $state('');

	onMount(() => {
		const pull = () => document.visibilityState === 'visible' && desk.pullOrders();
		const t = setInterval(pull, 60000);
		document.addEventListener('visibilitychange', pull);
		return () => {
			clearInterval(t);
			document.removeEventListener('visibilitychange', pull);
		};
	});

	const change = (what: 'mark' | 'drop', body: object, done = '') =>
		desk.run(async () => {
			desk.orders = (await call<{ orders: Order[] }>(what, body)).orders;
		}, done);

	function open() {
		mail = (cfg?.mail ?? []).join(', ');
		setup = !setup;
	}
	async function save(on: boolean, done: string) {
		busy = true;
		const ok = await desk.save('orders', { on, mail: mail.split(/[\s,;]+/).filter(Boolean) }, done);
		busy = false;
		return ok;
	}
	async function test() {
		busy = true;
		if (await desk.save('orders', { on: !!cfg?.on, mail: mail.split(/[\s,;]+/).filter(Boolean) }, ''))
			await desk.run(async () => void (await call('mailtest', {})), 'Письмо отправлено. Если его нет через пять минут, посмотрите в папке «Спам».');
		busy = false;
	}
</script>

<div class="adm__state" data-on={cfg?.on || undefined}>
	<p>
		{#if cfg?.on}<b>Сайт принимает заявки.</b> Они приходят сюда и на почту: {cfg.mail.join(', ')}.
		{:else}<b>Сайт пока не принимает заявки.</b> Вместо формы покупатель видит телефон салона и ссылку на ВКонтакте, корзина работает как список.{/if}
	</p>
	<button type="button" class="btn btn--outline btn--mini" aria-expanded={setup} onclick={open}>{setup ? 'Свернуть' : 'Настроить'}</button>
</div>
{#if setup}
	<div class="order adm__form">
		<h2>Приём заявок</h2>
		<div class="order__fields">
			<div class="field field--wide">
				<label for="adm-mail">Почта, на которую приходят заявки</label>
				<input type="text" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" id="adm-mail" bind:value={mail} placeholder="salon@yandex.ru" />
				<p class="adm__hint">Можно несколько адресов через запятую, до пяти.</p>
			</div>
		</div>
		{#if !cfg?.on}
			<div class="adm__warn">
				<p><b>Перед включением</b></p>
				<ul>
					<li>Подайте уведомление в Роскомнадзор: сайт начнёт собирать имена и телефоны.</li>
					{#if holes.length}<li>В документах сайта ещё не заполнены: {holes.join(', ')}. Пришлите их разработчику.</li>{/if}
					<li>Отправьте проверочное письмо и убедитесь, что оно дошло.</li>
				</ul>
			</div>
		{/if}
		<div class="adm__acts adm__acts--form">
			{#if cfg?.on}
				<button type="button" class="btn" disabled={busy} onclick={() => save(true, 'Почта сохранена.')}>Сохранить почту</button>
			{:else}
				<button type="button" class="btn" disabled={busy || !mail.trim()} onclick={async () => { if (await save(true, 'Готово, сайт принимает заявки.')) setup = false; }}>Включить приём заявок</button>
			{/if}
			<button type="button" class="btn btn--outline" disabled={busy || !mail.trim()} onclick={test}>Проверочное письмо</button>
			{#if cfg?.on}<Sure label="Выключить приём" act={() => save(false, 'Приём заявок выключен.')} />{/if}
		</div>
	</div>
{/if}

<div class="adm__head">
	<h2>Заявки</h2>
	<span>{desk.orders.length ? `${desk.orders.length} ${plural(desk.orders.length, 'заявка', 'заявки', 'заявок')}, новых ${desk.fresh}` : ''}</span>
	{#if desk.orders.length}
		<label class="adm__only">
			<span>Показать</span>
			<select bind:value={only}>
				<option value="">все</option>
				{#each STATUS as [v, label] (v)}<option value={v}>{label.toLowerCase()}</option>{/each}
			</select>
		</label>
	{/if}
</div>
{#if !list.length}
	<p class="inbox__note">{desk.orders.length ? 'С таким статусом заявок нет.' : 'Заявок пока нет. Новые появляются здесь сами, страницу обновлять не нужно.'}</p>
{/if}
{#each list as o (o.id)}
	<article class="ticket" data-status={o.status || 'new'}>
		<div class="ticket__top">
			<div>
				<p class="ticket__no">№ {o.id}</p>
				<p class="ticket__at">{when(o.at)}{o.by ? `, статус: ${o.by}` : ''}</p>
			</div>
			<select aria-label={'Статус заявки ' + o.id} value={o.status || 'new'} onchange={(ev) => change('mark', { id: o.id, status: (ev.currentTarget as HTMLSelectElement).value })}>
				{#each STATUS as [v, label] (v)}<option value={v}>{label}</option>{/each}
			</select>
		</div>
		<ul>
			{#each o.lines as l, i (i)}<li>{lineText(l)}</li>{/each}
		</ul>
		<dl>
			<dt>Имя</dt><dd>{o.name}</dd>
			<dt>Телефон</dt><dd><a href={'tel:+' + phoneDigits(o.phone)}>{o.phone}</a></dd>
			<dt>Связаться</dt><dd>{viaText(o.via)}</dd>
			{#if o.comment}<dt>Комментарий</dt><dd class="adm__pre">{o.comment}</dd>{/if}
			<dt>Согласие</dt><dd>дано, редакция от {o.consent.v}</dd>
		</dl>
		<div class="adm__acts">
			{#if o.mail === false}<p class="adm__hint adm__hint--bad">Письмо об этой заявке не ушло.</p>{/if}
			<Sure label="Удалить" aria={'Удалить заявку ' + o.id} act={() => change('drop', { id: o.id }, 'Заявка удалена.')} />
		</div>
	</article>
{/each}
{#if desk.orders.length}<p class="adm__hint">Заявки старше года удаляются сами: так обещает политика обработки данных на сайте. Из почты письма нужно удалять отдельно.</p>{/if}
