<script lang="ts">
	// Эскиз и готовая комната под одной линией: главная и страница «3D-проект». Перенесено из r31/home.body.html, стили .cmp в base.css.
	// Фото и эскиз делает tools/project_sketch.py.
	import { file } from '#lib';

	let { lazy = false }: { lazy?: boolean } = $props();
	let at = $state(50);
	const src = (k: string) => file(`photos/${k}-1440.webp`);
	const srcset = (k: string) => [720, 1440].map((w) => `${file(`photos/${k}-${w}.webp`)} ${w}w`).join(', ');
	const loading = $derived(lazy ? 'lazy' : 'eager');
	const sizes = '(max-width: 1000px) 94vw, 56vw';
</script>

<div class="cmp" style:--v={at / 100}>
	<img src={src('k-proekt')} srcset={srcset('k-proekt')} {sizes} {loading} width="1440" height="1008" decoding="async"
		alt="Готовая ванная: плитка под камень, зелёная тумба и овальное зеркало" />
	<img class="cmp__top" src={src('k-proekt-eskiz')} srcset={srcset('k-proekt-eskiz')} {sizes} {loading} width="1440" height="1008" decoding="async"
		alt="Та же ванная эскизом" />
	<input type="range" class="cmp__range" min="0" max="100" bind:value={at} aria-label="Сравнить эскиз и готовую комнату" />
	<span class="cmp__line" aria-hidden="true"></span>
	<span class="cmp__tag" aria-hidden="true">Эскиз</span><span class="cmp__tag cmp__tag--room" aria-hidden="true">Комната</span>
</div>
