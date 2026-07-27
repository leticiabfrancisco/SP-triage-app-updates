<script lang="ts">
	import { goto } from '$app/navigation';
	import { currentLang, t } from '$lib/i18n/store';
	import {
		flowState,
		setDepartureCountry,
		setDepartureLocation,
		setDepartureDate
	} from '$lib/stores/flowStore';
	import { resolveDepartureCountry, type CascadeSource } from '$lib/geolocation/cascade';
	import { detectDeviceCountry } from '$lib/geolocation/browserGeolocation';
	import { track } from '$lib/analytics/track';
	import { tripDetailsSubmittedProps } from '$lib/analytics/events';
	import CountrySelect from './CountrySelect.svelte';
	import LocationSelect from './LocationSelect.svelte';
	import DatePicker from './DatePicker.svelte';
	import { DEPARTURE_LOCATIONS, type DepartureLocation } from '$lib/trip/locations';

	export let countryCode: string;
	export let locations: DepartureLocation[] = DEPARTURE_LOCATIONS;
	export let serverDetectedCountry: string | null = null;

	$: departureCountry = $flowState.departureCountry ?? '';
	$: departureLocation = $flowState.departureLocation ?? '';
	$: departureDate = $flowState.departureDate ?? '';
	$: canContinue = Boolean(departureCountry && departureLocation && departureDate);

	// Tracks which cascade step produced the current departureCountry, for
	// analytics context only (FR-054-adjacent, data-model.md "Detected
	// Departure Country") — never shown to the shopper.
	let departureCountrySource: CascadeSource = 'country-of-purchase';

	// Apply the best synchronously-available departure-country default
	// (server-side geolocation, else the existing country-of-purchase
	// fallback) as soon as this screen mounts, but only while the shopper
	// hasn't made a manual choice (FR-049, FR-051).
	if (!$flowState.departureCountryManuallySet) {
		const initial = resolveDepartureCountry({
			sessionDepartureCountry: null,
			sessionManuallySet: false,
			serverIpCountry: serverDetectedCountry,
			deviceCountry: null,
			countryOfPurchase: $flowState.countryOfPurchase ?? countryCode
		});
		setDepartureCountry(initial.countryCode, false);
		departureCountrySource = initial.source;
	}

	// Kicks off the best-effort device-geolocation upgrade tied to the root
	// element's mount (an action, not onMount — see /memories/repo notes on
	// the onMount-in-tests issue in this project).
	function initDeviceGeolocation(_node: HTMLElement) {
		detectDeviceCountry().then((deviceCountry) => {
			if (!deviceCountry) return;

			const result = resolveDepartureCountry({
				sessionDepartureCountry: $flowState.departureCountry,
				sessionManuallySet: $flowState.departureCountryManuallySet,
				serverIpCountry: serverDetectedCountry,
				deviceCountry,
				countryOfPurchase: $flowState.countryOfPurchase ?? countryCode
			});
			setDepartureCountry(result.countryCode, false);
			departureCountrySource = result.source;
		});

		return {};
	}

	function extractValue(event: Event | CustomEvent<{ value: string }>): string {
		const customEvent = event as CustomEvent<{ value?: string }>;
		if (customEvent?.detail && typeof customEvent.detail.value === 'string') {
			return customEvent.detail.value;
		}

		return (event.target as HTMLSelectElement | HTMLInputElement)?.value ?? '';
	}

	function handleDepartureCountryChange(event: Event | CustomEvent<{ value: string }>) {
		const value = extractValue(event);
		setDepartureCountry(value, true);
		departureCountrySource = 'session';
	}

	function handleDepartureLocationChange(event: Event | CustomEvent<{ value: string }>) {
		const value = extractValue(event);
		setDepartureLocation(value || null);
	}

	function handleDepartureDateChange(event: Event | CustomEvent<{ value: string }>) {
		const value = extractValue(event);
		setDepartureDate(value);
	}

	function handleContinue() {
		track('trip_details_submitted', tripDetailsSubmittedProps(departureCountry, departureCountrySource));

		const params = new URLSearchParams({
			location: departureLocation,
			countryOfPurchase: $flowState.countryOfPurchase ?? countryCode,
			departureCountry
		});
		goto(`/form-scan/${countryCode}/instructions?${params.toString()}`);
	}

	function handleCancel() {
		goto(`/form-scan/${countryCode}`);
	}

	$: headingText = $currentLang === 'pt' ? $t['tripDetails.heading'] : 'Choose your trip details';
	$: cancelText = $currentLang === 'pt' ? 'Cancelar' : 'Cancel';
	$: saveText = $currentLang === 'pt' ? $t['tripDetails.continue'] : 'Save';
</script>

<div class="trip-details" use:initDeviceGeolocation>
	<div class="progress" aria-hidden="true">
		<div class="progress-segment progress-segment--active"></div>
		<div class="progress-segment progress-segment--active"></div>
	</div>

	<div class="content">
		<h1>{headingText}</h1>

		<CountrySelect
			id="departure-country-select"
			label={$t['tripDetails.departureCountry.label']}
			value={departureCountry}
			required={true}
			showFlags={true}
			variant="purchase"
			on:change={handleDepartureCountryChange}
		/>

		<LocationSelect
			id="departure-location-select"
			label={$t['tripDetails.departureLocation.label']}
			emptyMessage={$t['tripDetails.departureLocation.empty']}
			required={true}
			variant="purchase"
			countryCode={departureCountry || null}
			value={departureLocation}
			{locations}
			on:change={handleDepartureLocationChange}
		/>

		<DatePicker
			id="departure-date-input"
			label={$t['tripDetails.departureDate.label']}
			required={true}
			value={departureDate}
			on:change={handleDepartureDateChange}
			on:input={handleDepartureDateChange}
		/>
	</div>

	<div class="cta-area">
		<button type="button" class="btn btn-secondary" on:click={handleCancel}>
			{cancelText}
		</button>
		<button type="button" class="btn btn-primary" disabled={!canContinue} on:click={handleContinue}>
			{saveText}
		</button>
	</div>
</div>

<style>
	.trip-details {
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
		gap: 24px;
		padding: 0 32px;
		flex: 1;
	}

	h1 {
		font-family: var(--font-family);
		font-size: 20px;
		font-weight: 600;
		line-height: 24px;
		color: var(--color-text);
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
		height: 48px;
		min-height: 48px;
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

	.btn-primary:hover:not(:disabled) {
		background: var(--color-action-hover);
		color: var(--color-on-action);
		border-color: var(--color-action-hover);
	}

	.btn-primary:disabled {
		background: var(--color-divider);
		color: var(--color-text-secondary);
		cursor: not-allowed;
		box-shadow: none;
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
</style>
