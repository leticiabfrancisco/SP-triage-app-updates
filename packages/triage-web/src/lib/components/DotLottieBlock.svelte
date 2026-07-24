<script lang="ts">
	import { DotLottie } from '@lottiefiles/dotlottie-web';
	import PlaceholderBox from './PlaceholderBox.svelte';

	export let animationPath: string;
	export let fallbackSrc: string;
	export let fallbackAlt: string;
	export let width = 200;
	export let height = 200;

	let showFallback = false;
	let fallbackFailed = false;
	let player: DotLottie | undefined;

	$: showPlaceholder = showFallback && (!fallbackSrc || fallbackFailed);

	function handleFallbackError() {
		fallbackFailed = true;
	}

	function loadDotLottie(canvas: HTMLCanvasElement) {
		const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		if (prefersReducedMotion) {
			showFallback = true;
			return {};
		}

		try {
			player = new DotLottie({
				canvas,
				src: animationPath,
				autoplay: true,
				loop: true
			});
			player.addEventListener('loadError', () => {
				showFallback = true;
			});
		} catch {
			showFallback = true;
		}

		return {
			destroy() {
				player?.destroy();
			}
		};
	}
</script>

<div class="dotlottie-block" style="aspect-ratio: {width} / {height};">
	{#if showPlaceholder}
		<PlaceholderBox {width} {height} label={fallbackAlt} />
	{:else if showFallback}
		<img src={fallbackSrc} alt={fallbackAlt} width={width} height={height} on:error={handleFallbackError} />
	{:else}
		<canvas use:loadDotLottie {width} {height}></canvas>
	{/if}
</div>

<style>
	.dotlottie-block {
		width: 100%;
		max-width: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
		border-radius: 12px;
	}

	.dotlottie-block :global(.placeholder-box) {
		width: 100% !important;
		height: 100% !important;
		border-radius: 12px !important;
	}

	canvas {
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
