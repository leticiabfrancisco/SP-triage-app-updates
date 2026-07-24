/**
 * Reads `specs/content/i18n/locales/{en,fr,de,es,it,pt}/concierge.json` and
 * restructures each supported non-Spain country's airports so they can be
 * matched positionally across locales (airport `id`/country key values are
 * themselves translated per-locale, so the ISO `code` + array index is the
 * only stable cross-locale anchor — see research.md Decision 6).
 *
 * Returns: Map<isoCode, Array<{ en: airport, de?: airport, ... }>>
 * (one entry per en-locale airport, `en` always present).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const LOCALES = ['en', 'fr', 'de', 'es', 'it', 'pt'];
const SPAIN_ISO_CODE = 'es';

export function readConcierge(specsContentDir) {
	const byLocale = {};
	for (const locale of LOCALES) {
		const path = join(specsContentDir, 'i18n', 'locales', locale, 'concierge.json');
		byLocale[locale] = JSON.parse(readFileSync(path, 'utf-8')).list;
	}

	const countryEntriesByIsoCode = new Map();
	for (const country of Object.values(byLocale.en)) {
		if (country.code === SPAIN_ISO_CODE) continue;
		countryEntriesByIsoCode.set(country.code, country);
	}

	const countriesByIsoCode = new Map();
	for (const [isoCode, enCountry] of countryEntriesByIsoCode) {
		const localeCountries = {};
		for (const locale of LOCALES) {
			localeCountries[locale] = Object.values(byLocale[locale]).find((c) => c.code === isoCode);
		}

		const airports = enCountry.airports.map((_, index) => {
			const airportByLocale = {};
			for (const locale of LOCALES) {
				const airport = localeCountries[locale]?.airports?.[index];
				if (airport) airportByLocale[locale] = airport;
			}
			return airportByLocale;
		});

		countriesByIsoCode.set(isoCode, airports);
	}

	return countriesByIsoCode;
}
