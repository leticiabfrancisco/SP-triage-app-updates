<script lang="ts">
	import PlaceholderBox from './PlaceholderBox.svelte';

	export let src: string;

	let failed = false;
</script>

<div class="image-overlay-frame">
	{#if failed}
		<PlaceholderBox width={328} height={218} />
	{:else}
		<img class="step-image" {src} alt="" on:error={() => (failed = true)} />
	{/if}
</div>

<style>
	.image-overlay-frame {
		width: 100%;
		margin-left: 0;
		aspect-ratio: 296 / 196;
		overflow: hidden;
		border-radius: 12px;
	}

	.image-overlay-frame :global(.placeholder-box) {
		width: 100% !important;
		height: 100% !important;
		border-radius: 12px !important;
	}

	.step-image {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
</style>
