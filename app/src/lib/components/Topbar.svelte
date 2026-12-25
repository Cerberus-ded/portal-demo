<script lang="ts">
	// Верхняя полоса демо и шапка: салон, меню с разделами каталога, поиск, телефон, корзина.
	// Перенесено из r31/cat.body.html и home.body.html: та же разметка и те же классы base.css.
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { file, href } from '#lib';
	import { SALON } from '#lib/site.ts';
	import { live } from '#lib/live.svelte.ts';
	import { cart } from '#lib/cart.svelte.ts';
	import { collections } from '#lib/text.ts';
	import { freshCount, resetDemo, watchOrders } from '#lib/orders.ts';
	import type { NavSection } from '#lib/types.ts';

	let { nav, total }: { nav: NavSection[]; total: number } = $props();

	let drop = $state(false),
		menu = $state(false),
		stuck = $state(false),
		fresh = $state(0),
		armed = $state(false),
		unfolded = $state(false);
	let bar: HTMLElement, item: HTMLElement, proto: HTMLElement;

	const path = $derived(page.url.pathname);
	const inCatalog = $derived(page.route.id?.startsWith('/katalog') ?? false);
	const current = $derived(page.params.section);

	onMount(() => {
		cart.load();
		const wide = window.matchMedia('(min-width: 1181px)');
		// Высота шапки: от неё считаются липкая колонка фильтров и отступ при прокрутке к форме.
		// Открытое меню на телефоне не в счёт: оно лежит поверх страницы.
		const measure = () => {
			if (menu) return;
			document.documentElement.style.setProperty('--bar-h', Math.round(bar.getBoundingClientRect().height) + 'px');
		};
		const ro = new ResizeObserver(measure);
		ro.observe(bar);
		measure();
		// шапка прилипла к верху: под ней появляется лёгкая тень
		const io = new IntersectionObserver((seen) => (stuck = !seen[0].isIntersecting));
		io.observe(proto);

		let over = false,
			shut: ReturnType<typeof setTimeout>;
		const enter = () => {
			over = true;
			clearTimeout(shut);
			if (wide.matches) drop = true;
		};
		const leave = () => {
			over = false;
			if (wide.matches) shut = setTimeout(() => (drop = false), 160);
		};
		item.addEventListener('mouseenter', enter);
		item.addEventListener('mouseleave', leave);
		caret = () => (drop = over && wide.matches ? true : !drop);
		const outside = (ev: MouseEvent) => {
			if (!item.contains(ev.target as Node)) drop = false;
		};
		const esc = (ev: KeyboardEvent) => {
			if (ev.key === 'Escape') drop = menu = false;
		};
		document.addEventListener('click', outside);
		document.addEventListener('keydown', esc);

		const count = () => (fresh = freshCount());
		count();
		const unwatch = watchOrders(count);
		return () => {
			ro.disconnect();
			io.disconnect();
			document.removeEventListener('click', outside);
			document.removeEventListener('keydown', esc);
			unwatch();
		};
	});
	let caret = () => (drop = !drop);

	// переход на другую страницу закрывает меню
	$effect(() => {
		void path;
		drop = menu = false;
	});

	function reset() {
		if (!armed) {
			armed = true;
			setTimeout(() => (armed = false), 4000);
			return;
		}
		resetDemo();
		cart.clear();
		armed = false;
		location.reload();
	}
</script>

<!-- пока сайт не принимает заявки (их включают в админке), это видно каждому посетителю -->
<div class={['protobar', { 'protobar--open': unfolded }]} hidden={!live.ready || live.orders} bind:this={proto}>
	<div class="container protobar__in">
		<!-- на телефоне полоса свёрнута в строку, «Как попробовать» её раскрывает -->
		<p class="modeline">
			<span class="modeline__short">Новая версия сайта</span>
			<span class="modeline__full"
				>Новая версия сайта салона «Портал», пока демонстрационная. Цен нет: покупатель собирает позиции в корзину или оставляет заявку,
				менеджер называет цену. Заявки сохраняются только в этом браузере и никуда не отправляются.</span
			>
		</p>
		<button type="button" class="protomore" aria-expanded={unfolded} onclick={() => (unfolded = !unfolded)}>{unfolded ? 'Свернуть' : 'Как попробовать'}</button>
		<a class="protolink" href={href.desk()}>Заявки менеджеру <b>{fresh}</b></a>
		<button type="button" class="protolink" data-demo-reset data-armed={armed || undefined} onclick={reset}>
			{armed ? 'Точно стереть? Нажмите ещё раз' : 'Начать демо заново'}
		</button>
	</div>
</div>

<header class="topbar" bind:this={bar} data-open={menu ? '1' : '0'} data-stuck={stuck ? '1' : '0'}>
	<div class="topbar__strip">
		<div class="container">
			<span>{SALON.address}</span>
			<span><b>{live.everyDay ? 'Без выходных' : 'Часы работы'}:</b> {live.hours}{#if live.contacts.note}. <b>{live.contacts.note}</b>{/if}</span>
		</div>
	</div>
	<div class="container topbar__main">
		<a class="brand" href={href.home()}>
			<img src={file('photos/logo.svg')} alt="Портал, интерьерный салон" width="204" height="54" />
		</a>

		<nav class="nav" id="nav" aria-label="Главное меню">
			<ul class="nav__list">
				<li class="nav__item" bind:this={item}>
					<span class="nav__split">
						<a class="nav__top" href={href.catalog()} aria-current={inCatalog ? 'page' : undefined}>Каталог</a>
						<button type="button" class="nav__caret" aria-expanded={drop} aria-controls="catmenu" aria-label="Разделы каталога" onclick={() => caret()}></button>
					</span>
					<div class="nav__drop" id="catmenu" hidden={!drop}>
						<ul>
							<li>
								<a href={href.catalog()} aria-current={path.endsWith('/katalog/') ? 'true' : 'false'}>
									<b>Весь каталог</b><em>{collections(total)}</em>
								</a>
							</li>
							{#each nav as s (s.id)}
								<li>
									<a href={href.section(s.id)} aria-current={current === s.id ? 'true' : 'false'}>
										<b>{s.name}</b><em>{s.tag}</em>
									</a>
								</li>
							{/each}
						</ul>
					</div>
				</li>
				<li class="nav__item"><a class="nav__link" href={href.project()} aria-current={path.endsWith('/3d-proekt/') ? 'page' : undefined}>3D-проект</a></li>
				{#if live.hasPromos}<li class="nav__item"><a class="nav__link" href={href.home('#akcii')}>Акции</a></li>{/if}
				<li class="nav__item"><a class="nav__link" href={href.home('#raboty')}>Фотоотчёты</a></li>
				<li class="nav__item"><a class="nav__link" href={href.home('#o-nas')}>О нас</a></li>
				<li class="nav__item"><a class="nav__link" href={href.home('#kontakty')}>Контакты</a></li>
			</ul>
			<!-- звонок в одно касание из меню на телефоне и планшете: на компьютере номер стоит в шапке -->
			<div class="nav__call">
				<a class="btn" href={live.tel}>Позвонить: {live.phone}</a>
				<p>{live.everyDay ? 'Без выходных' : 'Часы работы'}: {live.hours}. {#if live.contacts.note}{live.contacts.note}. {/if}{SALON.address}.</p>
			</div>
		</nav>

		<div class="tools">
			<button type="button" class="seekbtn" data-seek aria-label="Поиск по каталогу" title="Поиск по каталогу ( / )"
				><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"
					><circle cx="10.5" cy="10.5" r="6.25" fill="none" stroke="currentColor" stroke-width="1.6" /><path
						d="M15.2 15.2 20.5 20.5"
						fill="none"
						stroke="currentColor"
						stroke-width="1.6"
						stroke-linecap="round"
					/></svg
				></button
			>
			<a class="tools__tel" href={live.tel}>
				<svg class="tools__ico" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"
					><path d="M6.6 3.5h2.6l1.4 4.1-2 1.4a12.5 12.5 0 0 0 6.4 6.4l1.4-2 4.1 1.4v2.6a2 2 0 0 1-2.1 2A16.5 16.5 0 0 1 4.6 5.6a2 2 0 0 1 2-2.1Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" /></svg
				>
				<b>{live.phone}</b>
				<span>позвонить в салон</span>
			</a>
			<a class="cart" href={href.cart()} aria-current={path.endsWith('/korzina/') ? 'page' : undefined}><svg class="cart__ico" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="M5 8h14l-1.2 11.5a1 1 0 0 1-1 .9H7.2a1 1 0 0 1-1-.9L5 8Zm4 0V7a3 3 0 0 1 6 0v1" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg><span>Корзина</span> <b>{cart.lines.length}</b></a>
			<button type="button" class="burger" aria-expanded={menu} aria-controls="nav" aria-label="Меню" onclick={() => (menu = !menu)}><span></span></button>
		</div>
	</div>
</header>
