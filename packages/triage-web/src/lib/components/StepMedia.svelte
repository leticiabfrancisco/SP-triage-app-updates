<script lang="ts">
	import { currentLang, t } from '$lib/i18n/store';
	import { localizeContent } from '$lib/content/localizeContent';
	import LottieBlock from './LottieBlock.svelte';
	import DotLottieBlock from './DotLottieBlock.svelte';
	import StepImage from './StepImage.svelte';
	import ReferenceImageViewer from './ReferenceImageViewer.svelte';

	export let animationPath: string | undefined = undefined;
	export let imageSrc: string | undefined = undefined;
	export let referenceImageSrc: string | undefined = undefined;
	export let referenceImageLabel: Record<string, string> | undefined = undefined;

	$: isDotLottie = animationPath?.endsWith('.lottie') ?? false;
</script>

{#if animationPath}
	{#if isDotLottie}
		<DotLottieBlock
			{animationPath}
			fallbackSrc={imageSrc ?? ''}
			fallbackAlt={$t['instructions.lottie.fallbackAlt']}
		/>
	{:else}
		<LottieBlock
			{animationPath}
			fallbackSrc={imageSrc ?? ''}
			fallbackAlt={$t['instructions.lottie.fallbackAlt']}
		/>
	{/if}
{:else if imageSrc}
	<StepImage src={imageSrc} />
{/if}

{#if referenceImageSrc}
	<div class="reference-image-spacer"></div>
	<ReferenceImageViewer
		src={referenceImageSrc}
		label={referenceImageLabel
			? localizeContent(referenceImageLabel, $currentLang)
			: $t['instructions.referenceImage.defaultLabel']}
		closeLabel={$t['instructions.imageOverlay.close']}
	/>
{/if}

<style>
	.reference-image-spacer {
		height: 16px;
	}
</style>
