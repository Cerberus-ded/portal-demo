<script lang="ts">
	// 3D-проект комнаты: перенесён из r31/cat.body.html (#project) и r31/cat.js (renderProject).
	import { href, file } from '#lib';
	import { SALON } from '#lib/site.ts';
	import { live } from '#lib/live.svelte.ts';
	import { plural } from '#lib/text.ts';
	import CallSalon from '#lib/components/CallSalon.svelte';
	import Compare from '#lib/components/Compare.svelte';
	import Crumbs from '#lib/components/Crumbs.svelte';
	import Head from '#lib/components/Head.svelte';
	import OrderForm from '#lib/components/OrderForm.svelte';
	import type { Line } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const LINE: Line = { s: 'project', brand: 'Услуга салона', coll: '3D-проект', code: '3D-PROEKT', variant: '3D-проект комнаты', vcode: '', finish: '', unit: '', qty: null };
	// коллекции, которые салон скрыл в админке, в примерах не показываем
	const examples = $derived(live.shown(data.examples));
</script>

<Head title="3D-проект комнаты: раскладка плитки и визуализация, салон «Портал», Димитровград" og="3D-проект вашей комнаты, салон «Портал»"
	description="Соберём ванную или кухню в программе по вашим размерам: раскладка плитки, визуализации и расчёт материалов. В подарок при покупке плитки. Салон «Портал», Димитровград, ул. Гончарова, 11." />

<main class="container">
	<Crumbs trail={[['3D-проект']]} />
	<div class="proj">
		<section class="proj__hero" aria-labelledby="proj-h">
			<div class="proj__text">
				<h1 id="proj-h">3D-проект <em>вашей комнаты</em></h1>
				<p class="proj__lead">
					Посмотрите на ванную или кухню до ремонта. Соберём комнату в программе по вашим размерам, разложим плитку и посчитаем, сколько материалов
					нужно.
				</p>
				<p class="gift proj__gift">В подарок при покупке плитки</p>
				<div class="proj__act">
					<a class="btn" href="#zakaz">Заказать 3D-проект</a>
					<a class="btn btn--outline" href="#primery">Смотреть примеры</a>
				</div>
			</div>
			<figure class="proj__shot">
				<Compare />
				<figcaption>
					Потяните линию: слева эскиз, справа готовая комната. На стенах и полу плитка <a href={href.item(data.hero.s, data.hero.slug)}>{data.hero.name}</a>,
					{data.hero.brand}.
				</figcaption>
			</figure>
		</section>

		<section aria-labelledby="proj-steps">
			<h2 id="proj-steps">Как это работает</h2>
			<ol class="steps">
				<li><h3>Выберите материалы</h3><p>В каталоге на сайте или в салоне на {SALON.addressShort}: там стоят образцы.</p></li>
				<li><h3>Пришлите размеры</h3><p>Комната, дверь, окно и сантехника. Подойдёт рисунок от руки.</p></li>
				<li><h3>Получите проект</h3><p>Сделаем раскладку по вашим размерам и визуализации, на которых комната видна целиком.</p></li>
				<li><h3>Закажите по расчёту</h3><p>Посчитаем, сколько нужно материалов, и привезём их под заказ. Поставка от 3 дней до 2 недель.</p></li>
			</ol>
		</section>

		<section class="proj__need" aria-labelledby="proj-need">
			<!-- план из r31/proekt-plan.svg, свой файл проекта -->
			<figure class="proj__plan">{@html data.plan}</figure>
			<div>
				<h2 id="proj-need">Что прислать для проекта</h2>
				<dl class="need">
					<div><dt>Размеры комнаты</dt><dd>Длина, ширина и высота, где дверь и окно. Можно нарисовать от руки, как на этом плане, и сфотографировать.</dd></div>
					<div><dt>Где стоит сантехника</dt><dd>Ванна или душ, раковина, унитаз, стиральная машина: раскладка плитки их учтёт.</dd></div>
					<div><dt>Что вам нравится</dt><dd>Коллекция из каталога или пара слов о стиле. Плитку, полы, обои и двери поможем подобрать.</dd></div>
				</dl>
			</div>
		</section>

		<section id="primery" aria-labelledby="proj-ex">
			<h2 id="proj-ex">Примеры в 3D</h2>
			<p class="proj__note">Интерьеры фабрик с плиткой из нашего каталога. Тур откроется на сайте фабрики: комнату можно рассмотреть со всех сторон.</p>
			<ul class="tours">
				{#each examples as i (i.code)}
					<li class="tour">
						<a class="tour__pic" href={i.tour} target="_blank" rel="noopener" aria-label={`Открыть 3D-тур: ${i.name}, ${i.brand}`}
							><img src={file(i.pic.u)} alt={'Интерьер с плиткой ' + i.name} width={i.pic.w} height={i.pic.h} loading="lazy" decoding="async" /><span>Открыть 3D-тур ↗</span></a
						>
						<p class="tour__name"><a href={href.item(i.s, i.slug)}>{i.name}</a><span>{i.brand}</span></p>
					</li>
				{/each}
			</ul>
			<p class="proj__note proj__note--more">
				Такой тур есть у {data.toured} {plural(data.toured, 'коллекции', 'коллекций', 'коллекций')} плитки: кнопка «Посмотреть в 3D-интерьере» на странице коллекции.
				<a href={href.section('plitka')}>Смотреть плитку</a>
			</p>
		</section>

		<section class="proj__order" id="zakaz" aria-labelledby="proj-ask">
			<div>
				<h2 id="proj-ask">Закажите 3D-проект</h2>
				<p>
					При покупке плитки проект в подарок. {live.orders ? 'Оставьте телефон' : 'Позвоните'}, и менеджер расспросит о комнате. Рисунок с размерами можно прислать во <a href={SALON.vk} target="_blank" rel="noopener">ВКонтакте</a> или
					принести в салон.
				</p>
				<p><a href={live.tel}>{live.phone}</a><br />{SALON.address}</p>
			</div>
			<div>
				{#if live.orders}
					<OrderForm key="project" consentV={data.consentV} title="Заявка на 3D-проект" note="Комната и пожелания"
						lead="Менеджер свяжется с вами, уточнит размеры и расскажет, как пойдёт работа над проектом."
						hint="Например: ванная 2,4 × 1,8 м, высота 2,6 м, нравится светлая плитка под камень" lines={() => [LINE]} />
				{:else}
					<CallSalon title="Обсудить проект" lead="Менеджер уточнит размеры и расскажет, как пойдёт работа над проектом." />
				{/if}
			</div>
		</section>
	</div>
</main>
