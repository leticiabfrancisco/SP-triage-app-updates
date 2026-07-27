<script lang="ts">
	import ImageOverlay from './ImageOverlay.svelte';

	export let src: string;
	export let label: string;
	export let closeLabel: string;

	let open = false;
</script>

<button type="button" class="reference-image-trigger" on:click={() => (open = true)}>
	{label}
</button>
{#if open}
	<ImageOverlay {src} alt="" {closeLabel} on:close={() => (open = false)} />
{/if}

<style>
	.reference-image-trigger {
		min-height: 48px;
		padding: 0 16px;
		width: 100%;
		font-family: var(--font-family);
		font-size: 16px;
		border-radius: 24px;
		border: 1px solid var(--color-text);
		background: var(--color-bg);
		color: var(--color-text);
		box-shadow: var(--shadow-default);
		cursor: pointer;
		align-self: stretch;
	}
</style>
