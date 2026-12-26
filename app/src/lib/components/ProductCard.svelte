<script lang="ts">
	// Карточка товара, одна для всех разделов (владелец 25.12.2026: «к общему виду с обоями»): квадратное фото с миниатюрами,
	// характеристики, другие цвета или модели, заявка и корзина (без приёма заявок звонок в салон); цены нет. У обоев данные артикулов грузятся файлом при первом
	// открытии (item.designs), у остальных характеристики коллекции. Перенесено из r31/cat.js (buildCard).
	import { file } from '#lib';
	import { swiper } from '#lib/fit.ts';
	import { live } from '#lib/live.svelte.ts';
	import { baseName, cardWords, isSeries, isTile, isWall, nameOf, sidesOf, tileMax } from '#lib/kinds.ts';
	import Zoom from './Zoom.svelte';
	import type { Design, Item } from '#lib/types.ts';

	let {
		item,
		at = $bindable(0),
		onCart,
		onForm
	}: { item: Item; at: number; onCart: (i: number) => void; onForm: (i: number) => void } = $props();

	// обои: характеристики коллекции, когда у артикула своих нет: как их называет карточка
	const WALL_KEYS: Record<string, string> = { 'Размер рулона': 'Размеры', Страна: 'Производство', 'Страна происхождения': 'Производство', 'Раппорт (см)': 'Раппорт' };
	const WALL_ROWS = ['Производство', 'Размеры', 'Раппорт', 'Основа', 'Покрытие', 'Вес'];
	// остальное: тип и размер самой позиции уже стоят выше; в карточку идут первые SPEC_MAX коротких строк, полная таблица на странице
	const SPEC_SKIP = ['Тип', 'Тип покрытия', 'Формат, см'], SPEC_MAX = 8, SPEC_LONG = 60, MATES_MAX = 12;

	let dlg: HTMLDialogElement;
	let body: HTMLElement;
	let shut: HTMLButtonElement;
	let img: HTMLImageElement | undefined = $state();
	let zoom: Zoom | undefined = $state();
	let shown = $state(false), added = $state(false), pic = $state(0);
	/** какое крупное фото уже приехало: пока оно едет, стоит мелкое */
	let loaded = $state('');
	/** альбомный ли снимок: плитка лежит, как у фабрики на фото */
	let land = $state(true);
	let designs = $state.raw<Record<string, Design>>({});
	let from = '';

	const x = $derived(item.vars[at]);
	const n = $derived(item.vars.length);
	const wall = $derived(isWall(item)), tile = $derived(isTile(item)), series = $derived(isSeries(item));
	const say = $derived(cardWords(item, x));
	const inf = $derived<Design>(designs[x.code] || {});
	// обои и плитка зовутся по артикулу производителя
	const name = $derived(wall ? inf.a || x.name.replace(/,.*$/, '') : tile && x.a ? x.a : item.any ? 'на выбор' : x.name);

	// характеристики: строки карточки и сколько строк коллекции в неё не вошло
	const specs = $derived.by((): { rows: [string, string][]; left: number } => {
		const all = item.specs || [];
		if (wall) {
			// что это за полотно, когда это не рулон: «бордюр», «панно»
			const what = /,\s*(.+)$/.exec(x.name)?.[1];
			const own: Record<string, string> = Object.fromEntries(inf.s || []);
			let told = 0;
			for (const [k, v] of all) {
				const key = WALL_KEYS[k] || k;
				if (!WALL_ROWS.includes(key)) continue;
				told++;
				if (!inf.s && v && !own[key]) own[key] = v;
			}
			const rows: [string, string][] = [['Тип товара', what ? say.t + ', ' + what : say.t], ['Бренд', item.brand], ['Коллекция', item.name], ['Артикул производителя', name]];
			return { rows: rows.concat(WALL_ROWS.filter((k) => own[k]).map((k): [string, string] => [k, own[k]])), left: all.length - told };
		}
		const rows: [string, string | undefined][] = [['Тип товара', say.t], ['Бренд', item.brand], [series ? 'Серия' : 'Коллекция', x.o || item.name]];
		if (tile && x.a) rows.push(['Название', nameOf(item, x)], ['Артикул производителя', x.a]);
		else if (!item.any) rows.push([say.id[0].toUpperCase() + say.id.slice(1), x.name]);
		rows.push(['Размер', x.z && x.z + ' см'], ['На фото', x.on]);
		let left = 0, taken = 0;
		// плитка из другой коллекции: характеристики этой коллекции не про неё
		if (!x.o) for (const [k, v] of all) {
			if (!v || v === '—' || SPEC_SKIP.includes(k)) continue;
			if (taken >= SPEC_MAX || v.length > SPEC_LONG) left++;
			else {
				taken++;
				rows.push([k, v]);
			}
		}
		return { rows: rows.filter((r): r is [string, string] => !!r[1]), left };
	});

	// фото позиции: сама она, дальше её интерьеры
	const pics = $derived([x.l].concat(
		wall ? Array.from({ length: inf.n || 0 }, (_, k) => `foto/${item.dir}/n/${x.code}-${k + 1}.webp`) : item.ci === 1 && item.pic ? [item.pic.u] : []
	));
	const src = $derived(file(pics[pic] || pics[0]));
	const alt = $derived((pic ? (wall ? 'Интерьер с обоями ' : 'Интерьер с плиткой ') : say.alt) + item.brand + ' ' + item.name + ', ' + say.id + ' ' + name);

	// плитка в общем масштабе каталога, остальное во всё фото
	const dims = $derived.by(() => {
		const c = tile && !pic ? sidesOf(x) : null;
		if (!c) return null;
		const w = land ? c.long : c.short, h = land ? c.short : c.long, k = 84 / tileMax(item);
		return { w, h, style: `width: ${w.n * k}%; height: ${h.n * k}%` };
	});

	// соседи: тот же рисунок обоев в других цветах, та же модель двери в других исполнениях, а нет таких — вся коллекция
	const mates = $derived.by(() => {
		const all = item.vars.map((y, i) => ({ y, i }));
		if (wall) {
			const same = inf.g ? all.filter(({ y }) => designs[y.code]?.g === inf.g) : [];
			return { head: 'Другие цвета', total: same.length, list: same };
		}
		const same = item.flat ? [] : all.filter(({ y }) => baseName(y) === baseName(x));
		const list = same.length > 1 ? same : all, total = list.length;
		const start = total > MATES_MAX ? Math.min(Math.max(0, list.findIndex(({ i }) => i === at) - 5), total - MATES_MAX) : 0;
		return { head: same.length > 1 ? 'Другие исполнения' : say.mates, total, list: list.slice(start, start + MATES_MAX) };
	});

	function pick(i: number) {
		at = i;
		pic = 0;
		added = false;
	}
	const move = (k: number) => n > 1 && pick((at + k + n) % n);
	const swipe = swiper(move);

	export function open(i: number) {
		pick(i);
		shown = true;
		if (!dlg.open) dlg.showModal();
		body.scrollTop = 0;
		shut.focus();
		const url = item.designs;
		if (!url || from === url) return;
		fetch(file(url)).then((r) => (r.ok ? r.json() : Promise.reject(new Error('designs ' + r.status)))).then((d) => {
			if (item.designs === url) { designs = d; from = url; }
		}).catch(() => {
			/* без данных артикула карточка показывает характеристики коллекции */
		});
	}
	const enlarge = () => zoom?.open(src, alt, !wall);
	/** закрыть карточку и показать это место страницы коллекции */
	function leaveTo(sel: string) {
		dlg.close();
		document.querySelector('.detail ' + sel)?.scrollIntoView({ block: 'start' });
	}
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_click_events_have_key_events -->
<dialog class="wcard" aria-label={`${say.alt}${item.brand}, ${item.name}, ${say.id} ${name}`} bind:this={dlg}
	onclick={(ev) => { if (ev.target === dlg) dlg.close(); }}
	onkeydown={(ev) => {
		if (zoom?.isOpen()) return;
		if (ev.key === 'ArrowLeft') { ev.preventDefault(); move(-1); }
		if (ev.key === 'ArrowRight') { ev.preventDefault(); move(1); }
	}}>
	<div class="wcard__box">
		<div class="wcard__head">
			<dl class="wcard__ids">
				<div><dt>бренд</dt><dd>{item.brand}</dd></div>
				<div><dt>{series ? 'серия' : 'коллекция'}</dt><dd>{item.name}</dd></div>
				<div><dt>{say.id}</dt><dd>{name}</dd></div>
			</dl>
			<button type="button" class="wcard__x" bind:this={shut} onclick={() => dlg.close()}>Закрыть</button>
		</div>
		<div class="wcard__body" bind:this={body}>
			<div class="wcard__media">
				<div class={['wcard__main', pic ? 'wcard__main--int' : tile ? 'wcard__main--tile' : item.flat ? '' : 'wcard__main--door']} role="presentation" {...swipe.on}>
					<span class="wcard__fig" data-dims={dims ? '' : undefined} style={dims?.style}>
						{#if shown}
							<!-- мелкое фото уже есть на странице: оно стоит, пока едет крупное -->
							<img class="wcard__img" bind:this={img} src={pic || loaded === src ? src : file(x.s)} {alt} decoding="async"
								onload={() => { if (img?.naturalWidth) land = img.naturalWidth >= img.naturalHeight; }}
								onclick={() => { if (!swipe.swiped()) enlarge(); }} />
							{#if !pic && loaded !== src}<img {src} alt="" hidden onload={() => (loaded = src)} />{/if}
						{/if}
						{#if dims}
							<!-- подписи сторон, как на чертеже: ширина под плиткой, высота сбоку -->
							<span class="wcard__dim wcard__dim--w" aria-hidden="true"><span>{dims.w.t} см</span></span>
							<span class="wcard__dim wcard__dim--h" aria-hidden="true"><span>{dims.h.t} см</span></span>
						{/if}
					</span>
					<div class="wcard__nav">
						<button type="button" class="wcard__arrow wcard__arrow--prev" aria-label="Предыдущая позиция" hidden={n < 2} onclick={() => move(-1)}>←</button>
						<button type="button" class="wcard__arrow wcard__arrow--next" aria-label="Следующая позиция" hidden={n < 2} onclick={() => move(1)}>→</button>
					</div>
					<button type="button" class="wcard__zoom" onclick={enlarge}>⤢ Увеличить</button>
				</div>
				<div class="wcard__thumbs" hidden={pics.length < 2}>
					{#if shown && pics.length > 1}
						{#each pics as u, k (u)}
							<button type="button" class="wcard__thumb" aria-label={k ? 'Интерьер ' + k : 'Фото товара'} aria-pressed={k === pic} onclick={() => (pic = k)}>
								<img src={file(k ? u : x.s)} alt="" loading="lazy" decoding="async" />
							</button>
						{/each}
					{/if}
				</div>
			</div>
			<div class="wcard__info">
				<h3 class="wcard__h">Характеристики</h3>
				<table class="wcard__specs">
					<tbody>{#each specs.rows as [k, v], i (i)}<tr><th>{k}</th><td>{v}</td></tr>{/each}</tbody>
				</table>
				<button type="button" class="wcard__more" hidden={!specs.left} onclick={() => leaveTo('.specs')}>Все характеристики</button>
				<div class="wcard__colors" hidden={mates.total < 2}>
					<p class="wcard__h">{mates.head}</p>
					<div class={['wcard__swatches', { 'wcard__swatches--pair': item.pair, 'wcard__swatches--door': !item.pair && !item.flat }]}>
						{#if shown && mates.total > 1}
							{#each mates.list as { y, i } (i)}
								<button type="button" class="wcard__swatch" title={y.name} aria-label={(wall ? 'Цвет ' : '') + y.name} aria-current={i === at ? 'true' : undefined} onclick={() => i !== at && pick(i)}>
									<img class="wcard__swatch-img" src={file(y.s)} alt="" decoding="async" />
								</button>
							{/each}
							{#if mates.list.length < mates.total}<button type="button" class="wcard__more" onclick={() => leaveTo('.coll__models')}>Все {mates.total}</button>{/if}
						{/if}
					</div>
				</div>
				<div class="wcard__acts">
					{#if live.orders}
						<button type="button" class="btn" onclick={() => { dlg.close(); onForm(at); }}>Оставить заявку</button>
						<button type="button" class="btn btn--outline" onclick={() => { onCart(at); added = true; }}>{added ? 'Добавлено' : 'В корзину'}</button>
					{:else}<a class="btn" href={live.tel}>Позвонить: {live.phone}</a>{/if}
				</div>
				<p class="wcard__note">
					{#if item.any}Дизайн снаружи и изнутри любой на выбор из каталога фабрики. Цена зависит от дизайна, назовём её по запросу.
					{:else}{wall ? 'Образцы этих обоев можно посмотреть в салоне' : 'Образцы стоят в салоне'}: цвет и фактуру по экрану не выбрать.{/if}
				</p>
			</div>
		</div>
	</div>
	<Zoom bind:this={zoom} />
</dialog>
