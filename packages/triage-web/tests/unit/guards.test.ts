import { describe, it, expect } from 'vitest';
import { getRedirectPath } from '$lib/flow/guards';
import type { FlowState } from '$lib/stores/flowStore';

const emptyState: FlowState = {
	countryOfPurchase: null,
	departureCountry: null,
	departureCountryManuallySet: false,
	departureLocation: null,
	departureDate: null
};

describe('getRedirectPath', () => {
	it('allows country-of-purchase from any state (no redirect)', () => {
		expect(getRedirectPath('es', emptyState, 'country-of-purchase')).toBeNull();
	});

	it('redirects trip-details to country-of-purchase when countryOfPurchase is missing', () => {
		expect(getRedirectPath('es', emptyState, 'trip-details')).toBe('country-of-purchase');
	});

	it('allows trip-details when countryOfPurchase is set', () => {
		const state: FlowState = { ...emptyState, countryOfPurchase: 'es' };
		expect(getRedirectPath('es', state, 'trip-details')).toBeNull();
	});

	it('redirects instructions to country-of-purchase when nothing is set (earliest incomplete step)', () => {
		expect(getRedirectPath('es', emptyState, 'instructions')).toBe('country-of-purchase');
	});

	it('redirects instructions to trip-details when countryOfPurchase is set but trip details incomplete', () => {
		const state: FlowState = { ...emptyState, countryOfPurchase: 'es' };
		expect(getRedirectPath('es', state, 'instructions')).toBe('trip-details');
	});

	it('redirects instructions to trip-details when only departure country/location are set (date missing)', () => {
		const state: FlowState = {
			...emptyState,
			countryOfPurchase: 'es',
			departureCountry: 'es',
			departureLocation: 'madrid-airport'
		};
		expect(getRedirectPath('es', state, 'instructions')).toBe('trip-details');
	});

	it('allows instructions when all trip details are complete', () => {
		const state: FlowState = {
			...emptyState,
			countryOfPurchase: 'es',
			departureCountry: 'es',
			departureLocation: 'madrid-airport',
			departureDate: '2026-08-01'
		};
		expect(getRedirectPath('es', state, 'instructions')).toBeNull();
	});
});
