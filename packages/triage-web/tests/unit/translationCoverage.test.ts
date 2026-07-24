import { describe, it, expect } from 'vitest';
import { en } from '$lib/i18n/translations/en';
import { fr } from '$lib/i18n/translations/fr';
import { de } from '$lib/i18n/translations/de';
import { es } from '$lib/i18n/translations/es';
import { it as itLang } from '$lib/i18n/translations/it';
import { pt } from '$lib/i18n/translations/pt';
import { ar } from '$lib/i18n/translations/ar';
import type { TranslationKey } from '$lib/i18n/translations/en';
import { countryNames } from '$lib/countries/names';
import { EU_27_CODES } from '$lib/countries/eu27';

const bundles: Record<string, Record<TranslationKey, string>> = {
	en,
	fr,
	de,
	es,
	it: itLang,
	pt,
	ar
};

describe('translation coverage', () => {
	const keys = Object.keys(en) as TranslationKey[];

	it.each(Object.entries(bundles))('every TranslationKey has a non-empty value in %s', (_lang, bundle) => {
		for (const key of keys) {
			expect(bundle[key], `missing/empty key "${key}"`).toBeTruthy();
			expect(bundle[key].trim().length).toBeGreaterThan(0);
		}
	});

	it.each(Object.entries(countryNames))('every EU-27 code has a country name entry in %s', (_lang, names) => {
		for (const code of EU_27_CODES) {
			expect(names[code], `missing country name for "${code}"`).toBeTruthy();
			expect(names[code].trim().length).toBeGreaterThan(0);
		}
	});

	it('all 7 supported languages are present in both translation and country-name bundles', () => {
		const expectedLangs = ['en', 'fr', 'de', 'es', 'it', 'pt', 'ar'];
		expect(Object.keys(bundles).sort()).toEqual(expectedLangs.sort());
		expect(Object.keys(countryNames).sort()).toEqual(expectedLangs.sort());
	});
});
