import { describe, it, expect } from 'vitest';
import { resolveDepartureCountry } from '$lib/geolocation/cascade';

const base = {
	sessionDepartureCountry: null,
	sessionManuallySet: false,
	serverIpCountry: null,
	deviceCountry: null,
	countryOfPurchase: 'es'
};

describe('resolveDepartureCountry', () => {
	it('returns the session choice when manually set, ignoring all other inputs', () => {
		const result = resolveDepartureCountry({
			...base,
			sessionDepartureCountry: 'fr',
			sessionManuallySet: true,
			serverIpCountry: 'de',
			deviceCountry: 'it'
		});
		expect(result).toEqual({ countryCode: 'fr', source: 'session' });
	});

	it('returns the server-ip country when session is not manually set', () => {
		const result = resolveDepartureCountry({
			...base,
			serverIpCountry: 'de',
			deviceCountry: 'it'
		});
		expect(result).toEqual({ countryCode: 'de', source: 'server-ip' });
	});

	it('returns the device country when server-ip is unavailable', () => {
		const result = resolveDepartureCountry({
			...base,
			deviceCountry: 'it'
		});
		expect(result).toEqual({ countryCode: 'it', source: 'device' });
	});

	it('falls back to country-of-purchase when neither server-ip nor device resolved', () => {
		const result = resolveDepartureCountry(base);
		expect(result).toEqual({ countryCode: 'es', source: 'country-of-purchase' });
	});

	it('does not use the session value when sessionManuallySet is false, even if present', () => {
		const result = resolveDepartureCountry({
			...base,
			sessionDepartureCountry: 'fr',
			sessionManuallySet: false,
			serverIpCountry: 'de'
		});
		expect(result).toEqual({ countryCode: 'de', source: 'server-ip' });
	});
});
