<script lang="ts">
	// Количество в корзине: − поле +. Перенесено из r31/cat.js (qtyBox).
	import { cart } from '#lib/cart.svelte.ts';
	import { qtyText, unitText } from '#lib/text.ts';
	import type { CartLine } from '#lib/types.ts';

	let { line, name }: { line: CartLine; name: string } = $props();
	const must = $derived(line.unit === 'шт.'), whole = $derived(line.unit !== 'м²');
	// пока печатают, в поле остаётся набранное: «12,» не превращается в «12»
	let typed = $state<string | null>(null);
	function input(v: string) {
		typed = v;
		const q = parseFloat(v.replace(',', '.').replace(/[^\d.]/g, '')) || 0;
		cart.setQty(line, whole ? Math.round(q) : q);
	}
	function step(by: number) {
		typed = null;
		cart.setQty(line, (line.qty || 0) + by);
	}
</script>

<div class="qty" data-empty={line.qty ? undefined : ''}>
	<div class="qty__field">
		<button type="button" aria-label={'Меньше: ' + name} disabled={must ? (line.qty ?? 1) <= 1 : !line.qty} onclick={() => step(-1)}>−</button>
		<input type="text" inputmode={whole ? 'numeric' : 'decimal'} autocomplete="off" maxlength="7" placeholder="—" aria-label={`Количество, ${line.unit}: ${name}`}
			value={typed ?? (line.qty ? qtyText(line.qty) : '')} oninput={(ev) => input(ev.currentTarget.value)} onchange={() => (typed = null)} />
		<button type="button" aria-label={'Больше: ' + name} onclick={() => step(1)}>+</button>
	</div>
	<span class="qty__unit">{unitText(line.unit, line.qty)}</span>
	{#if !must}<small class="qty__note">посчитает менеджер</small>{/if}
</div>
