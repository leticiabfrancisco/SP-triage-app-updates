<script lang="ts">
	import { t } from '$lib/i18n/store';
	import BackButton from './BackButton.svelte';

	export let showBack = false;
	export let backHref: string | undefined = undefined;
	export let backLabel = '';
</script>

<header>
	<div class="top-bar">
		<div class="top-bar-side top-bar-side--left">
			{#if showBack}
				<BackButton label={backLabel} href={backHref} iconOnly={true} tone="accent" />
			{/if}
		</div>
		<img class="brand-logo" src="/logo.svg" alt={$t['header.logo_alt']} />
		<div class="top-bar-side" aria-hidden="true"></div>
	</div>
</header>

<style>
	header {
		width: 100%;
		max-width: var(--max-content-width);
		margin: 0 auto;
		background: var(--color-bg);
	}

	.top-bar {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr) 44px;
		align-items: center;
		column-gap: 8px;
		padding: 12px 16px;
		border-bottom: 1px solid var(--color-border);
	}

	.top-bar-side {
		width: 44px;
		height: 44px;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.top-bar-side--left {
		justify-content: flex-start;
	}

	.brand-logo {
		height: auto;
		width: 184px;
		max-width: 100%;
		display: block;
		justify-self: center;
	}
</style>
