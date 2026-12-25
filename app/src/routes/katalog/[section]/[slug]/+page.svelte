<script lang="ts">
	// Страница коллекции: все модели, крупно по нажатию, заявка на выбранную. Перенесено из r31/cat.js (renderDetail).
	// ?m=3 в адресе: открыть с выбранной моделью (так ведёт поиск).
	import { tick } from 'svelte';
	import { afterNavigate } from '$app/navigation';
	import { href, file } from '#lib';
	import { SALON } from '#lib/site.ts';
	import { live } from '#lib/live.svelte.ts';
	import { cart } from '#lib/cart.svelte.ts';
	import { calcKind } from '#lib/calc.ts';
	import { isSeries, isTile, isWall, nameOf, units, words } from '#lib/kinds.ts';
	import { lineOf, lineText, qtyUnit } from '#lib/text.ts';
	import Calc from '#lib/components/Calc.svelte';
	import Crumbs from '#lib/components/Crumbs.svelte';
	import Finishes from '#lib/components/Finishes.svelte';
	import Head from '#lib/components/Head.svelte';
	import Interior from '#lib/components/Interior.svelte';
	import Kit from '#lib/components/Kit.svelte';
	import OrderForm from '#lib/components/OrderForm.svelte';
	import Viewer from '#lib/components/Viewer.svelte';
	import WallCard from '#lib/components/WallCard.svelte';
	import type { Spec } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const item = $derived(data.item);
	const n = $derived(item.vars.length);
	const say = $derived(words(item));
	const series = $derived(isSeries(item)), tile = $derived(isTile(item)), wall = $derived(isWall(item));

	let picked = $state(0);
	const selected = $derived(picked < n ? picked : 0);
	let added = $state(false);
	let barShown = $state(false);
	let viewer: { open: (i: number) => void } | undefined = $state();
	let form: OrderForm | undefined = $state();
	let ask: HTMLButtonElement | undefined = $state();
	let tiles: HTMLButtonElement[] = $state([]);

	// из поиска пришли к конкретной модели: она в рамке и видна
	afterNavigate(() => {
		const q = new URLSearchParams(location.search), v = q.get('v');
		// ?v=<код модели> ставят акции: номер ?m= после обновления каталога мог бы достаться другой модели
		const m = v ? item.vars.findIndex((x) => x.code === v) : Number(q.get('m')) || -1;
		picked = m >= 0 && m < n ? m : item.cover || 0;
		if (m >= 0) tick().then(() => tiles[picked]?.scrollIntoView({ block: 'nearest' }));
	});

	// на телефоне кнопка заявки закреплена внизу, пока на экране нет ни верхней кнопки, ни формы
	$effect(() => {
		const formEl = form?.root();
		if (!ask || !formEl) return;
		const seen: Record<string, boolean> = {};
		const io = new IntersectionObserver((list) => {
			for (const e of list) seen[e.target === ask ? 'ask' : 'form'] = e.isIntersecting;
			barShown = !(seen.ask || seen.form);
			if (barShown) document.body.setAttribute('data-askbar', '1');
			else document.body.removeAttribute('data-askbar');
		});
		io.observe(ask);
		io.observe(formEl);
		return () => {
			io.disconnect();
			document.body.removeAttribute('data-askbar');
		};
	});

	const unit = $derived(qtyUnit(item));
	// полы и плитка в м²: сколько, посчитает калькулятор или менеджер
	const qty = $derived(unit === 'м²' ? { unit: 'м²', one: false } : wall ? { unit: 'рулонов', one: false } : { unit: 'шт.', one: true });
	const line = (i: number, q: number | null, how: string | null = null) => lineOf(item, item.vars[i], q, how, data.F);
	function put(i: number, q: number | null, how: string | null = null) {
		cart.load();
		cart.add(line(i, q, how));
	}
	const addToCart = (i: number) => put(i, unit === 'м²' ? null : 1);
	function toCart() {
		addToCart(selected);
		added = true;
		setTimeout(() => (added = false), 1400);
	}
	// посчитанное калькулятором уходит в заявку или в корзину
	function counted(q: number, note: string, where: 'form' | 'cart') {
		if (where === 'cart') return put(selected, q, note);
		form?.setQty(q, note);
		form?.focus();
	}
	function toForm(i: number) {
		picked = i;
		form?.focus();
	}
	const list = (v: string[] | string | undefined) => ([] as string[]).concat(v || []);
	const styles = $derived(list(item.f.style));
	const kick = $derived([data.sec.short, item.brand].concat(styles).join(' · '));
	const door = $derived(item.any ? (list(item.f.kind).includes('Уличные') ? ', уличная входная дверь' : ', квартирная входная дверь') : null);

	// таблица характеристик. У входной двери она режется на части по группам («Полотно», «Короб»), части встают колонками;
	// таблица без групп режется на три части поровну. Итоговая строка у двери с группами — в первую часть, к фабрике
	const specs = $derived.by(() => {
		const own = item.specs || [];
		const rows: Spec[] = [['Фабрика', item.brand] as Spec].concat(styles.length ? [['Стиль', styles.join(', ')]] : [], own, item.sizes ? [['Размеры', item.sizes]] : []);
		const last: Spec = item.any ? ['Дизайн', 'любой на выбор, цена зависит от дизайна, по запросу'] : [say.total, String(n)];
		if (!item.pair) return [rows.concat([last])];
		const total = 3 + own.length, per = !own.some(([, v]) => v === null) && total > 6 ? Math.ceil(total / 3) : 0;
		const parts: Spec[][] = [[]];
		const add = (r: Spec) => {
			const cur = parts[parts.length - 1];
			if (cur.length && (r[1] === null || (per && cur.length >= per))) parts.push([r]);
			else cur.push(r);
		};
		rows.forEach(add);
		if (per) add(last);
		else parts[0].push(last);
		return parts;
	});

	// у четверти коллекций фабрика не дала текста: описание для поисковиков собираем из того, что есть
	const summary = $derived(`${item.name}, ${item.brand}: ${item.any ? 'дизайн любой на выбор' : `${n} ${units(item, n)}`}. Салон «Портал», ${SALON.address}. Цену и наличие назовёт менеджер.`);
</script>

<Head title={`${item.name}, ${item.brand}: ${data.sec.short.toLowerCase()} в салоне «Портал», Димитровград`} og={`${item.name}, ${item.brand}`} description={item.about || summary} />

{#snippet table(rows: Spec[])}
	<table>
		<tbody>
			{#each rows as [k, v, more], i (i)}
				{#if v === null}
					<!-- строка без значения — группа таблицы из прайса фабрики («Полотно», «Короб») -->
					<tr class="specs__grp"><th colspan="2" scope="colgroup">{k}</th></tr>
				{:else}
					<tr>
						<th>{k}</th>
						<td>
							{#if more && more.length}
								<!-- длинный перечень (цвета покрытия) прячется под строкой «N вариантов» -->
								<details class="specs__list"><summary>{v}</summary><p>{more.join(', ')}</p></details>
							{:else}{v}{/if}
						</td>
					</tr>
				{/if}
			{/each}
		</tbody>
	</table>
{/snippet}

<!-- что фабрика пишет о коллекции -->
{#snippet about()}
	<section class="specs">
		<h2>{series ? 'О серии' : 'О коллекции'}</h2>
		{#if item.about}<p class="specs__about">{item.about}</p>{/if}
		{#if item.pair}
			<div class="specs__cols">{#each specs as rows, i (i)}<div class="specs__part">{@render table(rows)}</div>{/each}</div>
		{:else}{@render table(specs[0])}{/if}
		{#each item.specNote || [] as s, i (i)}<p class="specs__note">{s}</p>{/each}
		<!-- что ещё можно заказать к серии, когда у фабрики нет картинок комплектации -->
		{#if item.more?.length}
			<p class="kit__cat">Ещё можно заказать</p>
			<ul class="kit__more">{#each item.more as m, i (i)}<li>{m}</li>{/each}</ul>
		{/if}
		{#if item.url}
			<a class="detail__src" href={item.url} target="_blank" rel="noopener">{series ? 'Серия' : 'Коллекция'} на сайте фабрики {item.brand}</a>
		{/if}
	</section>
{/snippet}

<main class="container">
	<Crumbs trail={[['Каталог', href.catalog()], [data.sec.short, href.section(item.s)], [item.name]]} />

	<div class="detail">
		<a class="btn btn--outline btn--mini detail__back" href={href.section(item.s)}>← Назад к {series ? 'сериям' : 'коллекциям'}</a>

		<div class="detail__top">
			<div class="detail__title">
				<p class="detail__kick">{kick}</p>
				<h1>{item.name}</h1>
			</div>
			<p>{item.any ? 'Дизайн любой на выбор · цена по запросу' : `${n} ${units(item, n)} · цена по запросу`}</p>
		</div>

		{#if live.isHidden(item.code)}
			<!-- салон скрыл коллекцию в админке: в каталоге её нет, но старая ссылка или закладка сюда приводит -->
			<div class="detail__off">
				<p><b>{series ? 'Эту серию' : 'Эту коллекцию'} сейчас не заказать.</b> Подберём похожую: посмотрите раздел или позвоните в салон.</p>
				<div class="empty__act">
					<a class="btn" href={href.section(item.s)}>{data.sec.short} в каталоге</a>
					<a class="btn btn--outline" href={live.tel}>Позвонить: {live.phone}</a>
				</div>
			</div>
		{/if}
		<!-- плитка: сначала интерьер коллекции, ниже каждая плитка в своих пропорциях. Обложка каталога обоев остаётся на карточке -->
		{#if item.ci === 1 && item.pic}{#key item.code}<Interior {item} pic={item.pic} />{/key}{/if}
		<!-- комната с этой коллекцией или примерочная открываются на сайте фабрики, в новой вкладке -->
		{#if item.tour}<a class="btn btn--outline detail__tour" href={item.tour} target="_blank" rel="noopener">Посмотреть в 3D-интерьере ↗</a>{/if}
		{#if item.fit}<a class="btn btn--outline detail__tour" href={item.fit} target="_blank" rel="noopener">Примерить в интерьере ↗</a>{/if}

		<!-- входная дверь: фото рядом с заявкой, характеристики и цвета ниже во всю ширину, колонками -->
		<div class={item.pair ? 'coll coll--pair' : 'coll'}>
			<section class="coll__models" aria-labelledby="models-h">
				<div class="variants__head">
					<h2 id="models-h">{say.list}</h2>
					<span class="count">{say.tap}</span>
				</div>
				<ul class={item.pair ? 'models models--pair' : tile ? 'models models--tile' : item.flat ? 'models models--flat' : 'models'}>
					{#each item.vars as x, i (i)}
						<li>
							<button type="button" class={item.pair ? 'model model--pair' : tile ? 'model model--tile' : 'model'} aria-pressed={i === selected} aria-label={'Рассмотреть крупно: ' + x.name}
								bind:this={tiles[i]} onclick={() => { picked = i; viewer?.open(i); }}>
								<span class="model__pic"><img class="model__img" src={file(x.s)} width={x.sw} height={x.sh} alt={say.alt + x.name} loading={i < 8 ? 'eager' : 'lazy'} decoding="async" /></span>
								<span class="model__name">{nameOf(item, x)}</span>
								{#if tile}
									<!-- тип, артикул и размер под фото, как в каталогах фабрик -->
									<span class="model__facts">
										{#each [['Тип', x.k], ['Артикул производителя', x.a], ['Размер', x.z ? x.z + ' см' : ''], ['Коллекция', x.o]] as [k, v] (k)}
											{#if v}<span class="model__fact"><span>{k}</span><span>{v}</span></span>{/if}
										{/each}
									</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
				{#if item.fin && !item.pair}<Finishes {item} colors={data.colors} />{/if}
			</section>

			<div class="coll__side">
				<div class="pick">
					<div class="pick__info">
						<p class="pick__tag">{item.any ? 'Серия ' + item.name : say.chosen}</p>
						<p class="pick__name">{item.vars[selected].name}</p>
						<p class="pick__fin">{item.brand}{door ?? (series ? ', серия ' : ', коллекция ') + item.name}</p>
					</div>
					<!-- дизайн серии любой: так и говорим, цену называет менеджер -->
					{#if item.any}
						<p class="pick__note">Дизайн снаружи и изнутри любой на выбор из каталога фабрики. Цена зависит от выбранного дизайна, назовём её по запросу.</p>
					{/if}
					<div class="pick__act">
						<button type="button" class="btn" bind:this={ask} onclick={() => form?.focus()}>Оставить заявку</button>
						<button type="button" class="btn btn--outline" onclick={toCart}>{added ? 'Добавлено' : 'В корзину'}</button>
						<button type="button" class="btn btn--outline" onclick={() => viewer?.open(selected)}>Рассмотреть крупно</button>
					</div>
				</div>

				{#if calcKind(item)}{#key item.code}<Calc {item} use={counted} />{/key}{/if}
				{#if !item.pair}{@render about()}{/if}

				<section class="visit">
					<h2>Посмотреть вживую</h2>
					<p>Образцы стоят в салоне: цвет и фактуру по экрану не выбрать.</p>
					<dl>
						<dt>Адрес</dt><dd>{SALON.address}</dd>
						<dt>Телефон</dt><dd><a href={live.tel}>{live.phone}</a></dd>
						<dt>Часы</dt><dd>{live.hours}</dd>
						<dt>Пишите</dt><dd><a href={SALON.vk} target="_blank" rel="noopener">ВКонтакте</a></dd>
					</dl>
				</section>
			</div>
			{#if item.pair}
				{@render about()}
				{#if item.fin}<Finishes {item} colors={data.colors} />{/if}
			{/if}
		</div>

		{#if data.kit}{#key item.code}<Kit {item} kit={data.kit} />{/key}{/if}

		<div class="coll__form">
			{#key item.code}
				<OrderForm bind:this={form} key="one" {qty} consentV={data.consentV} hint={say.hint}
					what={lineText(line(selected, null))}
					lines={(q, how) => [line(selected, q, how)]} />
			{/key}
		</div>

		<div class="askbar" hidden={!barShown}>
			<span>{item.vars[selected].name}</span>
			<button type="button" class="btn" onclick={() => form?.focus()}>Оставить заявку</button>
		</div>
	</div>
</main>

{#key item.code}
	{#if wall && item.lf}
		<WallCard {item} bind:this={viewer} bind:at={() => selected, (i) => (picked = i)} onCart={addToCart} onForm={toForm} />
	{:else}
		<Viewer {item} bind:this={viewer} bind:at={() => selected, (i) => (picked = i)} onCart={addToCart} onForm={toForm} />
	{/if}
{/key}
