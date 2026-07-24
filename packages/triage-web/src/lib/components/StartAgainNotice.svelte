<script lang="ts">
	export let message: string;
	export let actionLabel: string;

	import { createEventDispatcher } from 'svelte';
	const dispatch = createEventDispatcher<{ action: void }>();
</script>

<div class="start-again-notice">
	<span class="icon" aria-hidden="true">💬</span>
	<p>
		{message}
		<button type="button" class="start-again-action" on:click={() => dispatch('action')}>
			{actionLabel}
		</button>
	</p>
</div>

<style>
	.start-again-notice {
		display: flex;
		gap: 8px;
		align-items: flex-start;
		padding: 16px;
		background: var(--color-surface-subtle);
		border: 1px solid var(--color-divider);
		border-radius: 12px;
	}

	.start-again-notice p {
		font-family: var(--font-family);
		font-size: 14px;
		line-height: 16px;
		color: var(--color-text);
		margin: 0;
	}

	.start-again-action {
		background: none;
		border: none;
		padding: 0;
		font: inherit;
		color: var(--color-text);
		text-decoration: underline;
		cursor: pointer;
	}
</style>
