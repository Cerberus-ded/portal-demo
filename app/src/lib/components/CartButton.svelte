<script lang="ts">
	// «В корзину»: первое нажатие кладёт товар, второе открывает корзину. Перенесено из r31/cat.js (addToCart, paintAdd).
	import { goto } from '$app/navigation';
	import { href } from '#lib';
	import { cart } from '#lib/cart.svelte.ts';
	import type { CartLine } from '#lib/types.ts';

	let { line }: { line: CartLine } = $props();
	const there = $derived(cart.has(line));
</script>

<button type="button" class="btn btn--outline" data-in={there ? '' : undefined} onclick={() => (there ? goto(href.cart()) : cart.add(line))}>{there ? '✓ В корзине, открыть' : 'В корзину'}</button>
