import { describe, it, expect } from 'vitest';
import {
	welcomeViewedProps,
	languageSelectedProps,
	countryOfPurchaseSelectedProps,
	tripDetailsSubmittedProps,
	instructionsViewedProps,
	routingOutcomeReachedProps
} from '$lib/analytics/events';

const PII_KEYS = ['name', 'address', 'card', 'payment', 'email', 'phone'];

function assertNoPii(properties: Record<string, string>) {
	for (const key of Object.keys(properties)) {
		expect(PII_KEYS).not.toContain(key.toLowerCase());
	}
}

describe('analytics event payload builders', () => {
	it('welcomeViewedProps matches { countryCode }', () => {
		const props = welcomeViewedProps('es');
		expect(props).toEqual({ countryCode: 'es' });
		assertNoPii(props);
	});

	it('languageSelectedProps matches { lang }', () => {
		const props = languageSelectedProps('fr');
		expect(props).toEqual({ lang: 'fr' });
		assertNoPii(props);
	});

	it('countryOfPurchaseSelectedProps matches { countryCode }', () => {
		const props = countryOfPurchaseSelectedProps('de');
		expect(props).toEqual({ countryCode: 'de' });
		assertNoPii(props);
	});

	it('tripDetailsSubmittedProps matches { departureCountry, departureCountrySource }', () => {
		const props = tripDetailsSubmittedProps('it', 'server-ip');
		expect(props).toEqual({ departureCountry: 'it', departureCountrySource: 'server-ip' });
		assertNoPii(props);
	});

	it('instructionsViewedProps matches {}', () => {
		const props = instructionsViewedProps();
		expect(props).toEqual({});
		assertNoPii(props);
	});

	it('routingOutcomeReachedProps matches { outcome }', () => {
		expect(routingOutcomeReachedProps('digital-customs')).toEqual({ outcome: 'digital-customs' });
		expect(routingOutcomeReachedProps('send-to-planet')).toEqual({ outcome: 'send-to-planet' });
	});
});
