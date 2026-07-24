import { describe, it, expect } from 'vitest';
import { isValidEU27 } from '$lib/countries/eu27';
import { DEPARTURE_LOCATIONS } from '$lib/trip/locations';

describe('Departure locations placeholder data', () => {
	it('has unique code values', () => {
		const codes = DEPARTURE_LOCATIONS.map((loc) => loc.code);
		expect(new Set(codes).size).toBe(codes.length);
	});

	it('every countryCode is a valid EU-27 code', () => {
		for (const loc of DEPARTURE_LOCATIONS) {
			expect(isValidEU27(loc.countryCode)).toBe(true);
		}
	});

	it('every entry has a non-empty name string', () => {
		for (const loc of DEPARTURE_LOCATIONS) {
			expect(typeof loc.name).toBe('string');
			expect(loc.name).toBeTruthy();
		}
	});

	it('every entry has a valid locationType', () => {
		const validTypes = new Set(['airport', 'train_station', 'cruise_port', 'dropbox', 'other']);
		for (const loc of DEPARTURE_LOCATIONS) {
			expect(validTypes.has(loc.locationType)).toBe(true);
		}
	});

	it('is not empty', () => {
		expect(DEPARTURE_LOCATIONS.length).toBeGreaterThan(0);
	});
});
