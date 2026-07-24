import type { FlowState } from '$lib/stores/flowStore';

export type FlowStep = 'country-of-purchase' | 'trip-details' | 'instructions';

function isTripDetailsComplete(state: FlowState): boolean {
	return Boolean(state.departureCountry && state.departureLocation && state.departureDate);
}

/**
 * Returns the path (relative to `/form-scan/[country_code]/`) of the earliest
 * incomplete step, or `null` when `currentStep` is already reachable. Pure —
 * no I/O, no SvelteKit imports (research.md Task 5).
 */
export function getRedirectPath(
	countryCode: string,
	state: FlowState,
	currentStep: FlowStep
): string | null {
	const hasCountryOfPurchase = Boolean(state.countryOfPurchase);
	const hasTripDetails = isTripDetailsComplete(state);

	if (currentStep === 'country-of-purchase') {
		return null;
	}

	if (currentStep === 'trip-details') {
		return hasCountryOfPurchase ? null : 'country-of-purchase';
	}

	// currentStep === 'instructions'
	if (!hasCountryOfPurchase) {
		return 'country-of-purchase';
	}
	if (!hasTripDetails) {
		return 'trip-details';
	}
	return null;
}
