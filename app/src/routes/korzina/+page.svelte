<script lang="ts">
	// Корзина: слева товары с фото и количеством, справа одна заявка на все. Цены нет. Перенесено из r31/cat.js (renderCart).
	// Пока приём заявок выключен, вместо формы телефон и ВКонтакте: корзина остаётся списком, с которым звонят или пишут в салон.
	import { onMount, tick } from 'svelte';
	import { file, href } from '#lib';
	import { cart } from '#lib/cart.svelte.ts';
	import { live } from '#lib/live.svelte.ts';
	import { goodsCount, lineName, lineText } from '#lib/text.ts';
	import CallSalon from '#lib/components/CallSalon.svelte';
	import Crumbs from '#lib/components/Crumbs.svelte';
	import OrderForm from '#lib/components/OrderForm.svelte';
	import Qty from '#lib/components/Qty.svelte';
	import type { CartLine, Order } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let done = $state<Order | null>(null);
	// что убрали последним: { say, at, was }, чтобы вернуть, как было
	let gone = $state.raw<{ say: string; at: number; was: CartLine[] } | null>(null);
	let phone = $state(false), shared = $state(''), barShown = $state(false);
	let back: HTMLButtonElement | undefined = $state(), form: OrderForm | undefined = $state(), contacts: CallSalon | undefined = $state();
	onMount(() => {
		cart.load();
		phone = !!navigator.share && matchMedia('(pointer: coarse)').matches;
	});

	const n = $derived(cart.lines.length);
	const list = $derived(['Список из каталога салона «Портал»:'].concat(cart.lines.map((l, i) => i + 1 + '. ' + lineText(l))).join('\n'));
	const nameOf = (l: CartLine) => lineName(l).replace(/, арт\. .*$/, '');
	// точка остаётся в конце строки, а не переезжает на следующую
	const sub = (l: CartLine) => [l.kind, l.brand, l.art && 'арт. ' + l.art, l.finish].filter(Boolean).join('\u00a0· ');

	async function takeOut(say: string, at: number, left: CartLine[]) {
		gone = { say, at, was: cart.lines };
		cart.set(left);
		await tick();
		back?.focus();
	}
	function putBack() {
		if (gone) cart.set(gone.was);
		gone = null;
	}
	// список словами: на телефоне окно «Поделиться», на компьютере копия
	async function share() {
		if (phone) return void navigator.share({ text: list }).catch(() => {});
		shared = await navigator.clipboard.writeText(list).then(() => 'Список скопирован', () => 'Не скопировалось');
	}
	$effect(() => {
		void list;
		shared = '';
	});

	// на телефоне кнопка заявки (или звонка) закреплена внизу, пока формы нет на экране
	$effect(() => {
		const el = n && !done ? (form ?? contacts)?.root() : null;
		if (!el) return;
		const io = new IntersectionObserver(([e]) => {
			barShown = !e.isIntersecting;
			if (barShown) document.body.setAttribute('data-askbar', '1');
			else document.body.removeAttribute('data-askbar');
		});
		io.observe(el);
		return () => {
			io.disconnect();
			barShown = false;
			document.body.removeAttribute('data-askbar');
		};
	});
</script>

<svelte:head>
	<title>Корзина, салон Портал</title>
</svelte:head>

{#snippet undo()}
	<span>{gone?.say}</span><button type="button" class="btn btn--outline btn--mini" bind:this={back} onclick={putBack}>Вернуть</button>
{/snippet}

<main class="container">
	<Crumbs trail={[['Каталог', href.catalog()], ['Корзина']]} />
	<div class="pagehead">
		<h1>Корзина</h1>
		{#if live.ready}
			<p>Цен на сайте нет: соберите товары и {live.orders ? 'отправьте одну заявку' : 'позвоните или пришлите список'}, менеджер проверит наличие и назовёт цену.</p>
		{/if}
	</div>

	<div class={['basket', { 'basket--one': !n || done }]}>
		{#if !cart.ready || !live.ready}
			<p>Загружаем корзину.</p>
		{:else}
			{#if !done}
				<div class="basket__main">
					{#if n}
						<div class="basket__head">
							<h2>{goodsCount(n)}</h2>
							<button type="button" class="rail__reset" onclick={() => takeOut('Корзина очищена.', 0, [])}>Очистить корзину</button>
						</div>
						<ul class="basket__list">
							{#each cart.lines as l, i (l.s + l.code + l.vcode)}
								{#if gone?.at === i}<li class="basket__gone" role="status">{@render undo()}</li>{/if}
								<li class="basket__line">
									<!-- фото и название ведут к этой же модели на странице коллекции -->
									<svelte:element this={l.slug ? 'a' : 'span'} class="basket__pic" href={l.slug ? href.item(l.s, l.slug, '?v=' + encodeURIComponent(l.vcode)) : undefined} tabindex={l.slug ? -1 : undefined} aria-hidden="true">
										{#if l.pic}<img src={file(l.pic)} alt="" decoding="async" onerror={(ev) => ((ev.currentTarget as HTMLElement).hidden = true)} />{/if}
									</svelte:element>
									<div class="basket__what">
										<p class="basket__name">{#if l.slug}<a href={href.item(l.s, l.slug, '?v=' + encodeURIComponent(l.vcode))}>{nameOf(l)}</a>{:else}{nameOf(l)}{/if}</p>
										<p class="basket__sub">{sub(l)}</p>
									</div>
									<Qty line={l} name={nameOf(l)} />
									<button type="button" class="basket__x" aria-label={'Убрать из корзины: ' + nameOf(l)} onclick={() => takeOut('Убрали: ' + nameOf(l), i, cart.lines.filter((y) => y !== l))}>×</button>
								</li>
							{/each}
							{#if gone && gone.at >= n}<li class="basket__gone" role="status">{@render undo()}</li>{/if}
						</ul>
					{:else}
						<h2>В корзине пока пусто</h2>
						<p class="basket__lead">Откройте коллекцию, выберите модель и нажмите «В корзину». Здесь соберётся список, {live.orders ? 'и на всё сразу хватит одной заявки' : 'с которым удобно звонить, писать или идти в салон'}.</p>
						{#if gone}<p class="basket__gone" role="status">{@render undo()}</p>{/if}
					{/if}
					<div class="basket__acts">
						<a class={n ? 'btn btn--outline' : 'btn'} href={href.catalog()}>{n ? 'Добавить ещё' : 'В каталог'}</a>
						{#if n}<button type="button" class="btn btn--outline" onclick={share}>{shared || (phone ? 'Поделиться списком' : 'Скопировать список')}</button>{/if}
					</div>
				</div>
			{/if}
			{#if live.orders && (n || done)}
				<!-- одна и та же форма до и после отправки: после неё на месте формы остаётся «Заявка ушла менеджеру» -->
				<OrderForm bind:this={form} key="cart" consentV={data.consentV} lines={() => cart.lines.map((l) => ({ ...l }))} ondone={(o) => { done = o; gone = null; cart.set([]); }} />
			{:else if n}
				<CallSalon bind:this={contacts} lead="Позвоните или пришлите список сообщением: менеджер проверит наличие и назовёт цену." {list} />
			{/if}
			{#if done}<div class="basket__acts"><a class="btn" href={href.catalog()}>В каталог</a></div>{/if}
			{#if n && !done}
				<div class="askbar" hidden={!barShown}>
					<span>{goodsCount(n)}</span>
					{#if live.orders}<button type="button" class="btn" onclick={() => form?.focus()}>Оставить заявку</button>
					{:else}<a class="btn" href={live.tel}>Позвонить</a>{/if}
				</div>
			{/if}
		{/if}
	</div>
</main>
