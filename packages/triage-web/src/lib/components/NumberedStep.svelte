<script lang="ts">
	export let number: number;
</script>

<div class="numbered-step">
	<div class="step-number" aria-hidden="true">{number}</div>
	<div class="step-text">
		<slot />
	</div>
</div>

<style>
	.numbered-step {
		display: flex;
		gap: 8px;
	}

	.step-number {
		flex-shrink: 0;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--color-action);
		color: var(--color-on-action);
		display: flex;
		align-items: center;
		justify-content: center;
		font-family: var(--font-family);
		font-weight: 600;
		font-size: 16px;
		line-height: 20px;
	}

	.step-text {
		display: flex;
		flex-direction: column;
		gap: 4px;
		flex: 1;
		min-width: 0;
	}
</style>
