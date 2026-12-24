<script lang="ts">
	// Удаление в два нажатия: первое спрашивает, второе в ближайшие четыре секунды удаляет.
	let { label, act, aria }: { label: string; act: () => void; aria?: string } = $props();
	let armed = $state(false);
	let off: ReturnType<typeof setTimeout>;
	function press() {
		clearTimeout(off);
		if (armed) act();
		else off = setTimeout(() => (armed = false), 4000);
		armed = !armed;
	}
</script>

<button type="button" class="btn btn--outline btn--mini adm__del" data-armed={armed || undefined} aria-label={armed ? undefined : aria} onclick={press}>{armed ? 'Точно?' : label}</button>
