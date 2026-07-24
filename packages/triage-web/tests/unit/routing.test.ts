import { describe, it, expect } from 'vitest';
import { computeRoutingDecision } from '$lib/trip/routing';

describe('computeRoutingDecision', () => {
	it('routes to send-to-planet when departure country differs from country of purchase', () => {
		const result = computeRoutingDecision({
			countryOfPurchase: 'es',
			departureCountry: 'fr',
			digitalCustomsCountries: new Set(['es'])
		});
		expect(result).toBe('send-to-planet');
	});

	it('routes to send-to-planet when countries match but purchase country is not digital-customs', () => {
		const result = computeRoutingDecision({
			countryOfPurchase: 'fr',
			departureCountry: 'fr',
			digitalCustomsCountries: new Set(['es'])
		});
		expect(result).toBe('send-to-planet');
	});

	it('routes to digital-customs when countries match and purchase country is digital-customs', () => {
		const result = computeRoutingDecision({
			countryOfPurchase: 'es',
			departureCountry: 'es',
			digitalCustomsCountries: new Set(['es'])
		});
		expect(result).toBe('digital-customs');
	});
});
