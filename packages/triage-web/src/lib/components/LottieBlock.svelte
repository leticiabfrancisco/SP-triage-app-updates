<script lang="ts">
	import lottie, { type AnimationItem } from 'lottie-web';
	import PlaceholderBox from './PlaceholderBox.svelte';

	export let animationPath: string;
	export let fallbackSrc: string;
	export let fallbackAlt: string;
	export let width = 200;
	export let height = 200;

	let showFallback = false;
	let fallbackFailed = false;
	let animation: AnimationItem | undefined;

	$: showPlaceholder = showFallback && (!fallbackSrc || fallbackFailed);

	function handleFallbackError() {
		fallbackFailed = true;
	}

	function loadLottie(container: HTMLDivElement) {
		const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		if (prefersReducedMotion) {
			showFallback = true;
			return {};
		}

		try {
			animation = lottie.loadAnimation({
				container,
				renderer: 'svg',
				loop: true,
				autoplay: true,
				path: animationPath
			});
			animation.addEventListener('data_failed', () => {
				showFallback = true;
			});
		} catch {
			showFallback = true;
		}

		return {
			destroy() {
				animation?.destroy();
			}
		};
	}
</script>

<div class="lottie-block" style="aspect-ratio: {width} / {height};">
	{#if showPlaceholder}
		<PlaceholderBox {width} {height} label={fallbackAlt} />
	{:else if showFallback}
		<img src={fallbackSrc} alt={fallbackAlt} width={width} height={height} on:error={handleFallbackError} />
	{:else}
		<div class="lottie-container" use:loadLottie></div>
	{/if}
</div>


<style>
	.lottie-block {
		width: 100%;
		max-width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		border-radius: 12px;
	}

	.lottie-block :global(.placeholder-box) {
		width: 100% !important;
		height: 100% !important;
		border-radius: 12px !important;
	}

	.lottie-container {
		width: 100%;
		height: 100%;
	}

	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>
