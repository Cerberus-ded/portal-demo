<script lang="ts">
	// Кто входит в админку: добавить человека, поменять пароль, закрыть вход.
	import { onMount } from 'svelte';
	import { call } from '#lib/api.ts';
	import { desk, type Person } from './desk.svelte.ts';

	let people = $state.raw<Person[]>([]);
	let form = $state<{ kind: 'new' | 'pass' | 'off'; login: string; name: string; password: string; mine: string } | null>(null);
	let busy = $state(false);
	onMount(() => void desk.run(async () => void (people = (await call<{ people: Person[] }>('people')).people)));

	const open = (kind: 'new' | 'pass' | 'off', p?: Person) => (form = { kind, login: p?.login ?? '', name: p?.name ?? '', password: '', mine: '' });
	async function save(ev: SubmitEvent) {
		ev.preventDefault();
		const f = $state.snapshot(form)!;
		if (f.kind === 'new' && people.some((p) => p.login === f.login.trim().toLowerCase())) return desk.say('Такой логин уже есть.', true);
		busy = true;
		const done = { new: 'Вход добавлен. Передайте логин и пароль лично, не в общем чате.', pass: 'Пароль поменялся, на других устройствах нужно войти заново.', off: 'Вход закрыт.' };
		if (await desk.run(async () => void (people = (await call<{ people: Person[] }>(f.kind === 'off' ? 'personoff' : 'person', f)).people), done[f.kind])) form = null;
		busy = false;
	}
</script>

{#if form}
	<form class="order adm__form" onsubmit={save} autocomplete="off">
		<h2>{form.kind === 'new' ? 'Новый вход' : form.kind === 'pass' ? `Новый пароль: ${form.name}` : `Закрыть вход: ${form.name}`}</h2>
		<div class="order__fields">
			{#if form.kind === 'new'}
				<div class="field">
					<label for="pp-name">Имя</label>
					<input type="text" id="pp-name" required maxlength="40" bind:value={form.name} />
				</div>
				<div class="field">
					<label for="pp-login">Логин, латинскими буквами</label>
					<input type="text" id="pp-login" required maxlength="40" autocapitalize="off" autocorrect="off" spellcheck="false" bind:value={form.login} />
				</div>
			{/if}
			{#if form.kind !== 'off'}
				<div class="field">
					<label for="pp-pass">Новый пароль, от 10 знаков</label>
					<input type="password" id="pp-pass" required minlength="10" autocomplete="new-password" bind:value={form.password} />
				</div>
			{/if}
			<div class="field">
				<label for="pp-mine">Ваш нынешний пароль</label>
				<input type="password" id="pp-mine" required autocomplete="current-password" bind:value={form.mine} />
			</div>
		</div>
		<div class="adm__acts adm__acts--form">
			<button type="submit" class="btn" disabled={busy}>{form.kind === 'off' ? 'Закрыть вход' : 'Сохранить'}</button>
			<button type="button" class="btn btn--outline" onclick={() => (form = null)}>Отмена</button>
		</div>
	</form>
{/if}

<div class="adm__head">
	<h2>Кто входит в админку</h2>
	<span>{people.length || ''}</span>
	<button type="button" class="btn btn--mini" onclick={() => open('new')}>Добавить человека</button>
</div>
{#each people as p (p.login)}
	<article class="ticket adm__row">
		<div class="adm__rowtext"><b>{p.name}{p.login === desk.user?.login ? ' (это вы)' : ''}</b><span>логин {p.login}</span></div>
		<div class="adm__acts">
			<button type="button" class="btn btn--outline btn--mini" onclick={() => open('pass', p)}>Сменить пароль</button>
			{#if p.login !== desk.user?.login}<button type="button" class="btn btn--outline btn--mini" onclick={() => open('off', p)}>Закрыть вход</button>{/if}
		</div>
	</article>
{/each}
<p class="adm__hint">У всех входов одинаковые права. Забыли пароль оба: удалите на хостинге файл portal-data/users.json и настройте вход заново, правки и заявки останутся.</p>
