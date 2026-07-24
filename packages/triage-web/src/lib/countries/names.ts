import { en } from './countryNameData/en';
import { fr } from './countryNameData/fr';
import { de } from './countryNameData/de';
import { es } from './countryNameData/es';
import { it } from './countryNameData/it';
import { pt } from './countryNameData/pt';
import { ar } from './countryNameData/ar';

/**
 * Localized EU-27 display names, keyed by supported language code and then
 * by lowercased EU-27 country code. Separate from `TranslationBundle` since
 * this is a flat lookup table, not narrative UI copy (see research.md Task 4).
 */
export const countryNames: Record<string, Record<string, string>> = {
	en,
	fr,
	de,
	es,
	it,
	pt,
	ar
};
