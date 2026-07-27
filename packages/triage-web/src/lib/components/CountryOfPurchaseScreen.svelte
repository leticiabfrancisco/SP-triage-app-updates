<script lang="ts">
	import { goto } from '$app/navigation';
	import { currentLang, t } from '$lib/i18n/store';
	import { flowState, setCountryOfPurchase } from '$lib/stores/flowStore';
	import { track } from '$lib/analytics/track';
	import { countryOfPurchaseSelectedProps } from '$lib/analytics/events';
	import CountrySelect from './CountrySelect.svelte';

	export let countryCode: string;

	let selected = $flowState.countryOfPurchase ?? countryCode;

	function handleContinue() {
		setCountryOfPurchase(selected);
		track('country_of_purchase_selected', countryOfPurchaseSelectedProps(selected));
		goto(`/form-scan/${countryCode}/trip-details`);
	}

	function handleCancel() {
		goto(`/form-scan/${countryCode}`);
	}

	$: headingText =
		$currentLang === 'pt' ? $t['countryOfPurchase.heading'] : 'Choose your purchase details';
	$: countryLabelText =
		$currentLang === 'pt' ? $t['countryOfPurchase.label'] : 'Country of purchase';
	$: infoText =
		$currentLang === 'pt'
			? 'Se tiver formulários Tax Free de vários países, guiamo-lo por cada um separadamente.'
			: "If you have Tax Free forms from multiple countries, we'll guide you through each country separately.";
	$: cancelText = $currentLang === 'pt' ? 'Cancelar' : 'Cancel';
</script>

<div class="country-of-purchase">
	<div class="progress" aria-hidden="true">
		<div class="progress-segment progress-segment--active"></div>
		<div class="progress-segment"></div>
	</div>

	<div class="content">
		<h1>{headingText}</h1>

		<CountrySelect
			id="country-of-purchase-select"
			label={countryLabelText}
			required={true}
			showFlags={true}
			variant="purchase"
			bind:value={selected}
		/>

		<div class="info-box" role="note" aria-label="Country note">
			<span class="info-icon" aria-hidden="true">i</span>
			<p>{infoText}</p>
		</div>
	</div>

	<div class="cta-area">
		<button type="button" class="btn btn-secondary" on:click={handleCancel}>
			{cancelText}
		</button>
		<button type="button" class="btn btn-primary" on:click={handleContinue}>
			{$t['countryOfPurchase.continue']}
		</button>
	</div>
</div>

<style>
	.country-of-purchase {
		display: flex;
		flex-direction: column;
		gap: 22px;
		padding-bottom: 40px;
		min-height: calc(100dvh - 60px);
	}

	.progress {
		display: flex;
		gap: 8px;
		padding: 8px 32px 0;
	}

	.progress-segment {
		height: 6px;
		border-radius: 999px;
		flex: 1;
		background: #e5e7eb;
	}

	.progress-segment--active {
		background: #6450c7;
	}

	.content {
		display: flex;
		flex-direction: column;
		gap: 26px;
		padding: 0 32px;
		flex: 1;
	}

	h1 {
		font-family: var(--font-family);
		font-size: 20px;
		font-weight: 600;
		line-height: 28px;
		color: var(--color-text);
		margin: 0;
	}

	.info-box {
		display: flex;
		gap: 12px;
		align-items: flex-start;
		background: #dff0ff;
		border: 1px solid #8ac5ff;
		border-radius: 16px;
		padding: 14px 16px;
	}

	.info-icon {
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: #60a5fa;
		color: #fff;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-family: var(--font-family);
		font-size: 14px;
		font-weight: 700;
		line-height: 1;
		flex: 0 0 auto;
}

	.info-box p {
		font-family: var(--font-family);
		font-size: 14px;
		line-height: 20px;
		color: #1f2937;
		margin: 0;
	}

	.cta-area {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 0 32px;
	}

	.btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 40px;
		min-height: 44px;
		padding: 10px 16px;
		font-family: var(--font-family);
		font-size: 16px;
		font-weight: 400;
		line-height: 20px;
		border-radius: 24px;
		cursor: pointer;
		box-shadow: var(--shadow-default);
		white-space: nowrap;
	}

	.btn-primary {
		background: var(--color-action);
		color: var(--color-on-action);
		border: none;
	}

	.btn-primary:hover {
		background: var(--color-action-hover);
		color: var(--color-on-action);
		border-color: var(--color-action-hover);
	}

	.btn-secondary {
		background: #fff;
		color: var(--color-text);
		border: 1px solid #D9D9D9;
		box-shadow: 0px 2px 4px #B2B2B2;
	}

	.btn-secondary:hover {
		background: var(--color-action-hover);
		color: var(--color-on-action);
		border-color: var(--color-action-hover);
	}

	@media (max-width: 420px) {
		.info-box p {
			font-size: 13px;
			line-height: 19px;
		}
	}
</style>
