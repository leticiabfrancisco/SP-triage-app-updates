import { describe, it, expect } from 'vitest';
import { isValidEU27, EU_27_CODES } from '$lib/countries/eu27';

describe('EU-27 country code validation', () => {
	it('accepts all 27 valid EU member state codes', () => {
		const validCodes = ['at', 'be', 'bg', 'hr', 'cy', 'cz', 'dk', 'ee', 'fi', 'fr',
			'de', 'gr', 'hu', 'ie', 'it', 'lv', 'lt', 'lu', 'mt', 'nl',
			'pl', 'pt', 'ro', 'sk', 'si', 'es', 'se'];

		for (const code of validCodes) {
			expect(isValidEU27(code)).toBe(true);
		}
	});

	it('rejects invalid country codes', () => {
		expect(isValidEU27('us')).toBe(false);
		expect(isValidEU27('uk')).toBe(false);
		expect(isValidEU27('cn')).toBe(false);
		expect(isValidEU27('jp')).toBe(false);
		expect(isValidEU27('invalid')).toBe(false);
		expect(isValidEU27('xx')).toBe(false);
	});

	it('handles case-insensitive input', () => {
		expect(isValidEU27('ES')).toBe(true);
		expect(isValidEU27('Fr')).toBe(true);
		expect(isValidEU27('DE')).toBe(true);
		expect(isValidEU27('It')).toBe(true);
	});

	it('rejects undefined and empty string', () => {
		expect(isValidEU27(undefined)).toBe(false);
		expect(isValidEU27('')).toBe(false);
	});

	it('contains exactly 27 country codes', () => {
		expect(EU_27_CODES.size).toBe(27);
	});
});
