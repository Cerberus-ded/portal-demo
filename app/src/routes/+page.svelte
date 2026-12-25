<script lang="ts">
	// Главная: перенесена из r31/home.body.html демо-версии. Акции, контакты и свои фотоотчёты салон меняет в админке
	// (src/lib/live.svelte.ts).
	// заголовок первого экрана прежним шрифтом (--font-hero), остальной сайт одним Golos Text
	import '@fontsource/cormorant-garamond/cyrillic-400.css';
	import '@fontsource/cormorant-garamond/cyrillic-500-italic.css';
	import { onMount, tick } from 'svelte';
	import { href, file } from '#lib';
	import { SALON } from '#lib/site.ts';
	import { goodHref, goodKey, goodsOf, goodTitle } from '#lib/goods.ts';
	import { hourRows, live, untilText } from '#lib/live.svelte.ts';
	import { collections } from '#lib/text.ts';
	import Compare from '#lib/components/Compare.svelte';
	import Fill from '#lib/components/Fill.svelte';
	import Head from '#lib/components/Head.svelte';
	import PhotoReports from '#lib/components/PhotoReports.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// фото главной в двух размерах, как их собирает tools/build31.mjs
	const PICS: Record<string, [number, number]> = {
		'k-hero': [1280, 1920], 'k-dveri': [640, 960], 'k-plitka': [480, 640], 'k-poly': [640, 1000], 'k-oboi': [640, 1200], 'k-santehnika': [640, 960]
	};
	const src = (k: string) => file(`photos/${k}-${PICS[k][1]}.webp`);
	const srcset = (k: string) => PICS[k].map((w) => `${file(`photos/${k}-${w}.webp`)} ${w}w`).join(', ');
	// на телефоне карточки по две в ряд, пятая во всю ширину
	const roomSizes = (id: string) => `(max-width: 720px) ${id === 'santehnika' ? 90 : 45}vw, (max-width: 1100px) 30vw, 18vw`;

	// число коллекций на карточке раздела: без тех, что салон скрыл
	const fig = (id: keyof typeof data.rooms, ...ids: string[]) => {
		const was = data.rooms[id], off = live.hiddenIn(id, ...ids);
		return was && off ? collections(parseInt(was) - off) : was;
	};
	const rooms = $derived([
		{ id: 'mezhkomnatnye', fig: fig('mezhkomnatnye', 'vhodnye'), pic: 'k-dveri', alt: 'Бирюзовая межкомнатная дверь в светлой стене', w: 960, h: 1200, name: 'Двери' },
		{ id: 'plitka', fig: fig('plitka'), pic: 'k-plitka', alt: 'Стена из плитки под белый мрамор и бирюзовое кресло', w: 640, h: 800, name: 'Плитка' },
		{ id: 'poly', fig: fig('poly'), pic: 'k-poly', alt: 'Гостиная с полом под дуб', w: 1000, h: 1250, name: 'Полы' },
		{ id: 'oboi', fig: fig('oboi'), pic: 'k-oboi', alt: 'Стена с серыми обоями, столик с вазой', w: 1369, h: 1369, name: 'Обои' },
		{ id: 'santehnika', fig: data.rooms.santehnika, pic: 'k-santehnika', alt: 'Раковина на бирюзовой тумбе и круглое зеркало', w: 960, h: 1200, name: 'Сантехника' }
	]);
	const brand = (sec: string, name: string) => href.section(sec, '?brand=' + encodeURIComponent(name));
	// постоянная акция салона (владелец, 25.12.2026): стоит первой всегда, админка её не заменяет
	const ALWAYS = {
		id: 'dizain-proekt', title: 'Дизайн-проект в подарок при покупке плитки', till: 'постоянная акция', to: href.project(), label: 'Подробнее о проекте',
		terms: 'Дарим раскладку плитки по размерам вашей комнаты и визуализации. Подарок действует при покупке плитки в салоне «Портал», срок акции не ограничен.',
		items: [], places: []
	};
	// образец для демо: на сайте с админкой показываем только акции, которые добавил салон
	const SAMPLE = [
		{ title: 'Двери Лорд со скидкой 15%', till: 'до 31 декабря', to: brand('mezhkomnatnye', 'Лорд'), label: 'Смотреть двери' },
		{ title: 'Входные двери Торекс: замер бесплатно', till: 'до 31 декабря', to: href.section('vhodnye'), label: 'Смотреть входные двери' },
		{ title: 'Двери Хамелеон: наличники в подарок к комплекту', till: 'до конца года', to: brand('mezhkomnatnye', 'Хамелеон'), label: 'Смотреть двери' }
	];
	// до ответа сервера на странице только постоянная акция: чужие строки не должны мелькнуть ни у покупателя, ни у поисковика
	const promos = $derived([ALWAYS, ...(
		!live.ready ? []
			: !live.site ? SAMPLE.map((p) => ({ ...p, id: p.title, terms: '', items: [], places: [] }))
			: live.promos.map((p) => {
				const all = goodsOf(p), goods = all.filter((g) => !g.code || !live.isHidden(g.code));
				const items = goods.filter((g) => g.slug), places = goods.filter((g) => !g.slug);
				// одно место каталога или товары скрыли: ссылка справа, как раньше; иначе всё, что участвует, под названием
				const one = goods.length ? (places.length === 1 && !items.length ? goodHref(places[0]) : '') : all.length ? href.section(all[0].s) : href.catalog();
				return { id: p.id, title: p.title, till: untilText(p.until), terms: p.terms, label: 'Смотреть в каталоге', to: one, items, places: one ? [] : places };
			})
	)]);
	/** сколько товаров акции видно сразу; остальные открывает кнопка */
	const FEW = 6;
	let wide = $state<Record<string, boolean>>({});
	const foto = $derived(live.reports(data.foto));
	const max = $derived(live.contacts.max || data.max);
	// акции появились выше того места, куда вела ссылка (#kontakty), или это они и есть (#akcii): встаём на него ещё раз
	onMount(() => {
		if (live.ready || location.hash.length < 2) return;
		live.load().then(tick).then(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
	});

	const ABOUT: [string, string][] = [
		['Сервис', 'У нас большой опыт работы с отделочными материалами: двери, напольные покрытия, плитка, сантехника, обои и многое другое. Поможем подобрать материалы под ваш стиль и рассчитаем, сколько их нужно. Расскажем, что лучше выбрать, а от чего отказаться. Сделаем дизайн-проект в программе и дадим всю раскладку с визуализациями.'],
		['Качественные материалы', 'Все материалы, которые мы продаём, фабричного производства. На многие товары есть сертификаты качества, и все они проходят ОТК. Мы не продаём низкосортную продукцию и не работаем по «низу» рынка.'],
		['Большой ассортимент', 'Работаем в разных ценовых сегментах: предложим и бюджетные варианты отделки, и премиум-сегмент с эксклюзивными дизайнами и расцветками.'],
		['Эстетика', 'Идём в ногу со временем: у нас большой выбор дверей, плитки, обоев, напольных покрытий и сантехники с эксклюзивным неповторимым дизайном. Все тренды точно найдёте у нас.'],
		['Решаем сложные задачи', 'Нужны нестандартные двери, по эскизу или со сложным монтажом? Плитка или обои, которых нет ни у кого в городе? Найдём, исполним и подберём подходящий вариант.'],
		['Система лояльности', 'Для постоянных клиентов и на большой объём покупки действуют скидки. К каждому покупателю индивидуальный подход, а для больших и дизайнерских проектов сделаем выгодное коммерческое предложение.'],
		['Возим под заказ', 'Все материалы привозим под заказ, под каждого покупателя. Сроки поставки от 3 дней до 2 недель. Товары с индивидуальными характеристиками изготавливаются от 14 до 40 дней, в зависимости от производителя.']
	];

	// разметка салона для поисковиков (schema.org)
	const LD = $derived(`<script type="application/ld+json">${JSON.stringify(
		{
		 "@context": "https://schema.org",
		 "@type": "HomeAndConstructionBusiness",
		 "name": "Портал",
		 "description": "Салон отделочных материалов: межкомнатные и входные двери, плитка, напольные покрытия, обои и сантехника.",
		 "telephone": "+" + live.contacts.phone,
		 "address": {"@type": "PostalAddress", "streetAddress": "ул. Гончарова, 11", "addressLocality": "Димитровград", "addressRegion": "Ульяновская область", "addressCountry": "RU"},
		 "openingHoursSpecification": ([[["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], live.contacts.week], [["Saturday"], live.contacts.sat], [["Sunday"], live.contacts.sun]] as const)
		   .flatMap(([days, h]) => (h ? [{"@type": "OpeningHoursSpecification", "dayOfWeek": days, "opens": h[0], "closes": h[1]}] : [])),
		 "sameAs": ["https://vk.ru/portaldd"]
		}
	)}</`+`script>`);
</script>

<Head title="Салон «Портал» в Димитровграде: двери, плитка, полы, обои, сантехника" og="Салон «Портал» в Димитровграде"
	description="Салон отделочных материалов «Портал» в Димитровграде, ул. Гончарова, 11. Межкомнатные и входные двери, плитка, полы, обои и сантехника. Образцы коллекций стоят в салоне." />
<svelte:head>{@html LD}</svelte:head>

<main id="top">
	<section class="hero" aria-labelledby="h1">
		<figure class="hero__photo">
			<img src={src('k-hero')} srcset={srcset('k-hero')} alt="Светлая гостиная: белый диван, стол в зелёной плитке, стеклянная перегородка и открытая бирюзовая дверь" width="1280" height="512"
				sizes="(max-width: 720px) 165vw, (max-width: 1100px) 100vw, 75vw" fetchpriority="high" decoding="async" />
		</figure>
		<div class="container hero__in">
			<div class="hero__text">
				<div class="hero__head">
					<h1 id="h1">Интерьер<br /> начинается <em>здесь</em></h1>
					<p class="hero__cats">Двери · Плитка · Полы · Обои · Сантехника</p>
				</div>
				<div class="hero__act">
					<a class="btn" href={href.catalog()}>Смотреть каталог</a>
					<a class="btn btn--outline" href="#kontakty">Как доехать</a>
				</div>
				<button type="button" class="seekfield" data-seek
					><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"
						><circle cx="10.5" cy="10.5" r="6.25" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="M15.2 15.2 20.5 20.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg
					><span>Найти в каталоге: коллекция, фабрика, артикул</span><kbd>/</kbd></button
				>
			</div>
		</div>
	</section>

	<section class="container sec" id="razdely" aria-labelledby="h-razdely">
		<div class="head">
			<h2 id="h-razdely">Пять разделов каталога</h2>
			<p class="caption">Каждая карточка ведёт в каталог, уже открытый на своём разделе со своими фильтрами.</p>
		</div>
		<div class="rooms">
			{#each rooms as r (r.id)}
				<a class={r.fig ? 'room mat lift' : 'room mat lift room--soon'} href={href.section(r.id)}>
					<figure class="mat__fig"><img src={src(r.pic)} srcset={srcset(r.pic)} alt={r.alt} width={r.w} height={r.h} sizes={roomSizes(r.id)} loading="lazy" decoding="async" /></figure>
					<span class="room__body">
						<span class="room__name">{r.name}</span>
						<span class="room__fig"><b>{r.fig ? r.fig.split(' ')[0] : 'Скоро'}</b><span>{r.fig ? r.fig.split(' ')[1] : 'наполняем раздел'}</span></span>
					</span>
				</a>
			{/each}
		</div>
		{#if live.ready && !live.orders}<p class="note">Прототип главной. Число коллекций считается по каталогу, акции со сроком и работы демонстрационные.</p>{/if}
	</section>

	<div class="band">
		<section class="container sec" id="akcii" aria-labelledby="h-akcii">
			<div class="head">
				<h2 id="h-akcii">Что сейчас по акции</h2>
				<p class="caption">{#if live.ready && !live.site}Первая акция постоянная. Остальные строки демонстрационные: каждая ведёт в каталог, уже открытый на нужном разделе.{:else}Сроки и условия указаны у каждой акции.{/if}</p>
			</div>
			<div class="promos">
				{#each promos as p (p.id)}
					<article class="promo">
						<h3>{p.title}</h3>
						<p class="promo__till">{p.till}</p>
						{#if p.to}<a class="promo__go" href={p.to}>{p.label}</a>{/if}
						{#if p.terms}<p class="promo__terms">{p.terms}</p>{/if}
						{#if p.items.length || p.places.length}
							<div class="promo__goods">
								{#if p.places.length}
									<p class="promo__places">{#each p.places as g (goodKey(g))}<a class="promo__go" href={goodHref(g)}>{goodTitle(g)}</a>{/each}</p>
								{/if}
								{#if p.items.length}
									<ul class="promo__items">
										{#each wide[p.id] ? p.items : p.items.slice(0, FEW) as g (goodKey(g))}
											<li>
												<a class="promo__good" href={goodHref(g)}>
													{#if g.pic}<img src={file(g.pic)} alt="" loading="lazy" decoding="async" onerror={(e) => ((e.currentTarget as HTMLElement).style.visibility = 'hidden')} />{/if}
													<b>{goodTitle(g)}</b><span>{g.brand}</span>
												</a>
											</li>
										{/each}
									</ul>
									{#if p.items.length > FEW && !wide[p.id]}<button type="button" class="btn btn--outline btn--mini" onclick={() => (wide[p.id] = true)}>Показать все товары акции: {p.items.length}</button>{/if}
								{/if}
							</div>
						{/if}
					</article>
				{/each}
			</div>
			<p class="promos__terms">
				Организатор акций: <Fill legal={data.legal} k="name" hint="полное наименование ИП или ООО" />, Димитровград, ул. Гончарова, 11. Сроки
				указаны у каждой акции. Подробные условия, количество товара по акции, порядок и место получения скидки или подарка можно узнать у
				менеджера по телефону {live.phone} и в салоне.
			</p>
		</section>
	</div>

	<section class="container sec" id="proekt" aria-labelledby="h-proekt">
		<div class="p3d">
			<div class="p3d__text">
				<h2 id="h-proekt">3D-проект <em>вашей комнаты</em></h2>
				<p class="lead">
					Посмотрите на ванную или кухню до ремонта. Соберём комнату в программе по вашим размерам, разложим плитку и посчитаем, сколько материалов
					нужно.
				</p>
				<p class="gift">В подарок при покупке плитки</p>
				<p><a class="btn" href={href.project()}>Подробнее о 3D-проекте</a></p>
			</div>
			<figure class="p3d__shot"><Compare lazy /></figure>
		</div>
	</section>

	<section class="container sec" id="raboty" aria-labelledby="h-raboty">
		<div class="head">
			<h2 id="h-raboty">Фотоотчёты</h2>
			<p class="caption">
				{foto.length ? 'Готовые объекты с нашими материалами: у каждого объекта свои фото. Нажмите на фото, чтобы посмотреть крупно.' : 'Скоро здесь появятся фотографии наших работ.'}
			</p>
		</div>
		{#if foto.length}<PhotoReports list={foto} />{/if}
	</section>

	<section class="container sec" id="brendy" aria-labelledby="h-brendy">
		<div class="head">
			<h2 id="h-brendy">Фабрики и бренды, с которыми работаем</h2>
			<p class="caption">
				Список из вашего ТЗ и присланных каталогов. Фабрики, чьи коллекции уже есть в каталоге, ведут в него сразу с фильтром. Остальные можно
				посмотреть в салоне.
			</p>
		</div>
		<div class="facts">
			{#each data.facts as f (f.name)}
				<section>
					<h3>{f.name}</h3>
					<ul>{#each f.brands as b (b.name)}<li>{#if b.sec}<a href={brand(b.sec, b.name)}>{b.name}</a>{:else}{b.name}{/if}</li>{/each}</ul>
				</section>
			{/each}
			<section class="facts__wide">
				<h3>Сантехника</h3>
				<ul>{#each data.sant as b (b)}<li>{b}</li>{/each}</ul>
				<p><a href={href.section('santehnika')}>Бренды сантехники по категориям</a></p>
			</section>
		</div>
	</section>

	<div class="band--ink">
		<section class="container sec" id="o-nas" aria-labelledby="h-onas">
			<div class="about">
				<div class="about__text">
					<div class="head head--flush">
						<h2 id="h-onas">О нас</h2>
						<p class="lead">
							Подходим к ремонту комплексно и индивидуально. Всё для внутренней и внешней отделки можно подобрать и заказать в одном месте, в нашем
							салоне «Портал».
						</p>
					</div>
					<h3 class="about__sub">Что вы получаете, когда обращаетесь к нам</h3>
					<ul class="about__list">
						{#each ABOUT as [name, words] (name)}<li><b>{name}.</b> {words}</li>{/each}
					</ul>
					<p class="about__end">Если вы планируете ремонт, будем рады видеть вас в салоне. Выбирайте лучшее для своего дома, а мы в этом поможем.</p>
				</div>
				<div class="visit" id="kontakty">
					<h3 class="about__sub">Приходите посмотреть вживую</h3>
					<p class="visit__note">Цвет и фактуру по экрану не выбрать. Образцы всех коллекций стоят в салоне.</p>
					<dl class="contacts">
						<div>
							<dt>Адрес</dt>
							<dd><a href={SALON.map} target="_blank" rel="noopener">{SALON.address}</a><br />{SALON.near}</dd>
						</div>
						<div><dt>Телефон</dt><dd><a href={live.tel}>{live.phone}</a></dd></div>
						<div>
							<dt>График работы</dt>
							<dd>{#if live.everyDay}Без выходных<br />{/if}{#each hourRows(live.contacts) as [d, h], i (d)}{#if i}<br />{/if}{d} <span>{h}</span>{/each}{#if live.contacts.note}<br /><b>{live.contacts.note}</b>{/if}</dd>
						</div>
						<div>
							<dt>Пишите нам</dt>
							<dd>
								<a href={SALON.vk} target="_blank" rel="noopener">Группа ВКонтакте</a><br />
								{#if max}<a href={max} target="_blank" rel="noopener">Макс</a>{:else if !live.orders}<mark class="legal-fill">ссылка на Макс</mark>{/if}
							</dd>
						</div>
					</dl>
					<div class="hero__act">
						<a class="btn" href={live.tel}>Позвонить в салон</a>
						<a class="btn btn--outline" href={SALON.map} target="_blank" rel="noopener">Открыть на Яндекс Картах</a>
						<a class="btn btn--outline" href={SALON.vk} target="_blank" rel="noopener">Написать во ВКонтакте</a>
						{#if max}<a class="btn btn--outline" href={max} target="_blank" rel="noopener">Написать в Макс</a>{/if}
					</div>
				</div>
			</div>
		</section>
	</div>
</main>
