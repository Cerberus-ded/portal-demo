<script lang="ts">
	// Стоит на месте формы заявки, пока приём заявок выключен в админке: позвонить или написать в салон.
	// list: список товаров из корзины, кнопки «Написать» копируют его, чтобы вставить в сообщение.
	import { SALON } from '#lib/site.ts';
	import { live } from '#lib/live.svelte.ts';

	let {
		title = 'Узнать цену и наличие',
		lead = 'Позвоните или напишите в салон: менеджер подтвердит наличие и назовёт цену.',
		what = '',
		list = ''
	}: { title?: string; lead?: string; what?: string; list?: string } = $props();
	const copy = () => void (list && navigator.clipboard?.writeText(list).catch(() => {}));

	let el: HTMLElement | undefined = $state();
	export const root = () => el;
</script>

<section class="order" bind:this={el}>
	<h2>{title}</h2>
	<p class="order__lead">{lead}</p>
	{#if what}<p class="order__what">{what}</p>{/if}
	<div class="order__foot">
		<a class="btn" href={live.tel}>Позвонить: {live.phone}</a>
		<a class="btn btn--outline" href={SALON.vk} target="_blank" rel="noopener" onclick={copy}>Написать во ВКонтакте</a>
		{#if live.contacts.max}<a class="btn btn--outline" href={live.contacts.max} target="_blank" rel="noopener" onclick={copy}>Написать в Макс</a>{/if}
	</div>
	{#if list}<p class="order__lead">Когда нажмёте «Написать», список товаров скопируется: вставьте его в сообщение.</p>{/if}
	<p class="order__lead">Часы работы: {live.hours}. {SALON.address}.</p>
</section>
