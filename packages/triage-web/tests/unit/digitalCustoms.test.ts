import { describe, it, expect } from 'vitest';
import { isValidEU27 } from '$lib/countries/eu27';
import { DIGITAL_CUSTOMS_COUNTRIES } from '$lib/trip/digitalCustoms';

describe('Digital-customs countries list', () => {
	it('is non-empty', () => {
		expect(DIGITAL_CUSTOMS_COUNTRIES.size).toBeGreaterThan(0);
	});

	it('every member is a valid EU-27 code', () => {
		for (const code of DIGITAL_CUSTOMS_COUNTRIES) {
			expect(isValidEU27(code)).toBe(true);
		}
	});
});
