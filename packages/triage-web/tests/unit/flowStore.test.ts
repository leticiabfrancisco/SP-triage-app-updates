import { describe, it, expect, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import {
	flowState,
	setCountryOfPurchase,
	setDepartureCountry,
	setDepartureLocation,
	setDepartureDate,
	readFlowState,
	resetFlowState
} from '$lib/stores/flowStore';

describe('flowStore', () => {
	beforeEach(() => {
		sessionStorage.clear();
		resetFlowState();
	});

	it('starts with an empty default state', () => {
		const state = get(flowState);
		expect(state.countryOfPurchase).toBeNull();
		expect(state.departureCountry).toBeNull();
		expect(state.departureCountryManuallySet).toBe(false);
		expect(state.departureLocation).toBeNull();
		expect(state.departureDate).toBeNull();
	});

	it('setCountryOfPurchase sets countryOfPurchase and smart-defaults departureCountry', () => {
		setCountryOfPurchase('es');
		const state = get(flowState);
		expect(state.countryOfPurchase).toBe('es');
		expect(state.departureCountry).toBe('es');
		expect(state.departureCountryManuallySet).toBe(false);
	});

	it('setDepartureCountry(code, true) marks manual and clears departureLocation', () => {
		setCountryOfPurchase('es');
		setDepartureLocation('madrid-airport');
		setDepartureCountry('fr', true);
		const state = get(flowState);
		expect(state.departureCountry).toBe('fr');
		expect(state.departureCountryManuallySet).toBe(true);
		expect(state.departureLocation).toBeNull();
	});

	it('does not overwrite a manual departureCountry when countryOfPurchase changes again', () => {
		setCountryOfPurchase('es');
		setDepartureCountry('fr', true);
		setCountryOfPurchase('de');
		const state = get(flowState);
		expect(state.countryOfPurchase).toBe('de');
		expect(state.departureCountry).toBe('fr');
	});

	it('setDepartureCountry(code, false) only applies when not manually set', () => {
		setDepartureCountry('es', false);
		expect(get(flowState).departureCountry).toBe('es');

		setDepartureCountry('fr', true);
		setDepartureCountry('de', false);
		expect(get(flowState).departureCountry).toBe('fr');
	});

	it('setDepartureLocation updates state', () => {
		setDepartureLocation('madrid-airport');
		expect(get(flowState).departureLocation).toBe('madrid-airport');
	});

	it('setDepartureDate updates state', () => {
		setDepartureDate('2026-08-01');
		expect(get(flowState).departureDate).toBe('2026-08-01');
	});

	it('persists to sessionStorage under triage-web-flow', () => {
		setCountryOfPurchase('es');
		const raw = sessionStorage.getItem('triage-web-flow');
		expect(raw).toBeTruthy();
		expect(JSON.parse(raw as string).countryOfPurchase).toBe('es');
	});

	it('readFlowState reads persisted state without the Svelte store', () => {
		setCountryOfPurchase('es');
		setDepartureDate('2026-08-01');
		const state = readFlowState();
		expect(state.countryOfPurchase).toBe('es');
		expect(state.departureDate).toBe('2026-08-01');
	});

	it('readFlowState returns default state when sessionStorage is empty', () => {
		const state = readFlowState();
		expect(state.countryOfPurchase).toBeNull();
	});

	it('degrades gracefully when sessionStorage throws', () => {
		const originalSetItem = Storage.prototype.setItem;
		Storage.prototype.setItem = () => {
			throw new Error('QuotaExceededError');
		};

		expect(() => setCountryOfPurchase('es')).not.toThrow();
		expect(get(flowState).countryOfPurchase).toBe('es');

		Storage.prototype.setItem = originalSetItem;
	});
});
