<script lang="ts">
	// Админка салона: вход и вкладки. Данные и права проверяет сервер (static/api/index.php), здесь только экраны.
	import { onMount } from 'svelte';
	import { href } from '#lib';
	import { call } from '#lib/api.ts';
	import { desk, type Person } from '#lib/admin/desk.svelte.ts';
	import Contacts from '#lib/admin/Contacts.svelte';
	import Hidden from '#lib/admin/Hidden.svelte';
	import Orders from '#lib/admin/Orders.svelte';
	import People from '#lib/admin/People.svelte';
	import Promos from '#lib/admin/Promos.svelte';
	import Reports from '#lib/admin/Reports.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const TABS = [['orders', 'Заявки'], ['promos', 'Акции'], ['reports', 'Фотоотчёты'], ['contacts', 'Контакты'], ['hidden', 'Скрыть коллекцию'], ['people', 'Доступ']] as const;
	let tab = $state<(typeof TABS)[number][0]>('orders');
	let f = $state({ code: '', login: '', name: '', password: '' });
	let busy = $state(false);

	onMount(() => void desk.start());

	async function enter(ev: SubmitEvent) {
		ev.preventDefault();
		busy = true;
		const what = desk.stage === 'setup' ? 'setup' : 'login';
		if (await desk.run(async () => desk.enter((await call<{ user: Person }>(what, f)).user))) f = { code: '', login: '', name: '', password: '' };
		busy = false;
	}
	function pick(id: typeof tab) {
		desk.msg = null;
		tab = id;
	}
</script>

<svelte:head>
	<title>{desk.fresh && desk.stage === 'in' ? `(${desk.fresh}) ` : ''}Админка, салон Портал</title>
</svelte:head>

<header class="container admbar">
	<p class="admbar__name"><b>Портал</b> <span>админка</span></p>
	<div class="adm__acts">
		<a class="btn btn--outline btn--mini" href={href.home()} target="_blank">Открыть сайт</a>
		{#if desk.stage === 'in'}<button type="button" class="btn btn--outline btn--mini" onclick={() => desk.leave()}>Выйти</button>{/if}
	</div>
</header>

<main class="container admin">
	{#snippet note()}
		<p class="adm__msg" role="status" hidden={!desk.msg} data-bad={desk.msg?.bad ? '1' : '0'}>{desk.msg?.text}</p>
	{/snippet}

	{#if desk.stage === 'loading'}
		<p class="inbox__note">Открываем админку.</p>
	{:else if desk.stage === 'none'}
		<h1>Админка</h1>
		<p class="inbox__note">Здесь нет серверной части, поэтому войти нельзя. Админка заработает, когда сайт лежит на хостинге с PHP.</p>
	{:else if desk.stage !== 'in'}
		<form class="order adm__login" onsubmit={enter}>
			<h1>{desk.stage === 'setup' ? 'Первый вход' : 'Вход в админку'}</h1>
			{@render note()}
			{#if desk.stage === 'setup'}
				<p class="inbox__note">
					Код лежит на хостинге в файле <b>portal-data/kod.txt</b>: эта папка рядом с папкой сайта, откройте её в файловом менеджере хостинга.
					Затем придумайте логин и пароль.
				</p>
				<div class="field">
					<label for="in-code">Код из файла</label>
					<input type="text" id="in-code" required autocapitalize="characters" autocomplete="off" spellcheck="false" bind:value={f.code} />
				</div>
				<div class="field">
					<label for="in-name">Ваше имя</label>
					<input type="text" id="in-name" required maxlength="40" autocomplete="name" bind:value={f.name} />
				</div>
			{/if}
			<div class="field">
				<label for="in-login">Логин{desk.stage === 'setup' ? ', латинскими буквами' : ''}</label>
				<input type="text" id="in-login" required autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="username" bind:value={f.login} />
			</div>
			<div class="field">
				<label for="in-pass">Пароль{desk.stage === 'setup' ? ', от 10 знаков' : ''}</label>
				<input type="password" id="in-pass" required minlength={desk.stage === 'setup' ? 10 : undefined} autocomplete={desk.stage === 'setup' ? 'new-password' : 'current-password'} bind:value={f.password} />
			</div>
			<button type="submit" class="btn" disabled={busy}>{busy ? 'Проверяем' : 'Войти'}</button>
		</form>
	{:else}
		<h1>Здравствуйте, {desk.user?.name}</h1>
		<div class="admtabs" role="group" aria-label="Что меняем">
			{#each TABS as [id, name] (id)}
				<button type="button" aria-pressed={tab === id} onclick={() => pick(id)}>{name}{#if id === 'orders' && desk.fresh}<b aria-label={`новых ${desk.fresh}`}>{desk.fresh}</b>{/if}</button>
			{/each}
		</div>
		{@render note()}
		<!-- вкладки не закрываются, а прячутся: недописанная форма не теряется -->
		<section class="adm__list" hidden={tab !== 'orders'}><Orders holes={data.holes} /></section>
		<section class="adm__list" hidden={tab !== 'promos'}><Promos sections={data.sections} /></section>
		<section class="adm__list" hidden={tab !== 'reports'}><Reports built={data.foto} /></section>
		<section class="adm__list" hidden={tab !== 'contacts'}><Contacts /></section>
		<section class="adm__list" hidden={tab !== 'hidden'}><Hidden sections={data.sections} /></section>
		{#if tab === 'people'}<section class="adm__list"><People /></section>{/if}
	{/if}
</main>
