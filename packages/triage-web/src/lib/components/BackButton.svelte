<script lang="ts">
	import { goto } from '$app/navigation';

	export let label: string;
	export let iconOnly = false;
	export let tone: 'default' | 'accent' = 'default';
	// Explicit navigation target for the logical previous step in the flow.
	// Falls back to raw browser history when omitted. Prefer passing `href`
	// wherever the previous step is known (i.e. always, except one-off/legacy
	// usages) — relying on `history.back()` alone breaks whenever a screen was
	// reached via a forward `goto()` that isn't the shopper's most recent
	// browsing step (e.g. "Start Again" resetting the flow and navigating
	// forward to Country of Purchase: the actual previous history entry is the
	// stale Instructions page, which no longer accepts a reset flow state and
	// redirects, so the Back button appears to do nothing).
	export let href: string | undefined = undefined;

	function handleClick() {
		if (href) {
			goto(href);
		} else {
			history.back();
		}
	}
</script>

<button
	type="button"
	class="back-button"
	class:back-button--icon-only={iconOnly}
	class:back-button--accent={tone === 'accent'}
	on:click={handleClick}
	aria-label={label}
>
	<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
		<path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
	</svg>
	{#if !iconOnly}
		<span>{label}</span>
	{/if}
</button>

<style>
	.back-button {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-width: 44px;
		min-height: 44px;
		padding: 8px 12px;
		background: none;
		border: none;
		cursor: pointer;
		color: var(--color-text);
		font-family: var(--font-family);
		font-size: 14px;
		font-weight: 500;
	}

	.back-button--icon-only {
		padding: 8px;
		width: 40px;
		height: 40px;
		min-width: 40px;
		min-height: 40px;
		justify-content: center;
	}

	.back-button--accent {
		color: #6450c7;
	}

	[dir='rtl'] .back-button svg {
		transform: scaleX(-1);
	}
</style>
