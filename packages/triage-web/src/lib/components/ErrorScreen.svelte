<script lang="ts">
	import { t } from '$lib/i18n/store';
</script>

<section role="alert" aria-atomic="true">
	<div class="error-container">
		<div class="error-icon" aria-hidden="true">
			<svg width="64" height="64" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
				<circle cx="32" cy="32" r="30" stroke="#ef4444" stroke-width="3" fill="none" />
				<path d="M32 18v20M32 44v4" stroke="#ef4444" stroke-width="3" stroke-linecap="round" />
			</svg>
		</div>
		<h1>{$t['error.invalid_link.title']}</h1>
		<p class="message">{$t['error.invalid_link.message']}</p>
		<p class="guidance">{$t['error.invalid_link.guidance']}</p>
	</div>
</section>

<style>
	section {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 60vh;
		padding: var(--spacing-xl);
		text-align: center;
	}

	.error-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--spacing-md);
		max-width: 320px;
	}

	.error-icon {
		margin-bottom: var(--spacing-sm);
	}

	h1 {
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--color-text);
		line-height: 1.3;
	}

	.message {
		font-size: 1rem;
		color: var(--color-text-secondary);
		line-height: 1.5;
	}

	.guidance {
		font-size: 0.875rem;
		color: var(--color-text-secondary);
		margin-top: var(--spacing-sm);
	}
</style>
