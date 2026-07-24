<script lang="ts">
	/**
	 * Shared terminal-state placeholder for a failed animation or image
	 * (FR-007/FR-007c). Fixed to the failed asset's intended width/height so
	 * no layout shift occurs. Uses existing design-system neutral/surface
	 * tokens and the app's established 12px corner-radius convention (see
	 * LottieBlock.svelte/.step-image) rather than new arbitrary values.
	 */
	export let width: number;
	export let height: number;
	export let label: string | undefined = undefined;
</script>

<div
	class="placeholder-box"
	style="width: {width}px; height: {height}px; border-radius: 12px;"
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
></div>

<style>
	.placeholder-box {
		background: var(--color-divider);
		flex-shrink: 0;
	}
</style>
