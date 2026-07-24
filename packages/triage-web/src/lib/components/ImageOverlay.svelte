<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let src: string;
	export let alt: string;
	export let closeLabel: string;

	const dispatch = createEventDispatcher<{ close: void }>();
</script>

<div class="image-overlay" role="dialog" aria-modal="true">
	<img class="image-overlay-frame" src={src} {alt} />
	<button type="button" class="close-button" aria-label={closeLabel} on:click={() => dispatch('close')}>
		<span aria-hidden="true">✕</span>
	</button>
</div>

<style>
	.image-overlay {
		position: fixed;
		inset: 0;
		z-index: 100;
		background: #010403;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.image-overlay-frame {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.close-button {
		position: absolute;
		top: 24px;
		right: 16px;
		width: 40px;
		height: 40px;
		border-radius: 24px;
		background: var(--color-bg);
		border: 1px solid var(--color-divider);
		box-shadow: var(--shadow-default);
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
	}

	@media (min-width: 768px) {
		.image-overlay-frame {
			width: auto;
			height: auto;
			max-width: var(--desktop-image-max-width);
			max-height: 90vh;
		}
	}
</style>
