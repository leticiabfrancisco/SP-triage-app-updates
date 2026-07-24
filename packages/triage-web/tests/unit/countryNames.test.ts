import { describe, it, expect } from 'vitest';
import { EU_27_CODES } from '$lib/countries/eu27';
import { SUPPORTED_LANGUAGES } from '$lib/i18n/languages';
import { countryNames } from '$lib/countries/names';

describe('EU-27 country name localization', () => {
	it('has an entry for every supported language', () => {
		for (const lang of SUPPORTED_LANGUAGES) {
			expect(countryNames[lang.code]).toBeDefined();
		}
	});

	it('has a non-empty name for every EU-27 code in every supported language', () => {
		for (const lang of SUPPORTED_LANGUAGES) {
			for (const code of EU_27_CODES) {
				const name = countryNames[lang.code]?.[code];
				expect(name, `${lang.code}/${code}`).toBeTruthy();
				expect(typeof name).toBe('string');
			}
		}
	});
});
