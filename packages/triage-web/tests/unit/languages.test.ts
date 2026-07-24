import { describe, it, expect } from 'vitest';
import { SUPPORTED_LANGUAGES, SUPPORTED_CODES } from '$lib/i18n/languages';

describe('Languages module', () => {
	it('defines exactly 7 supported languages', () => {
		expect(SUPPORTED_LANGUAGES).toHaveLength(7);
	});

	it('all languages have code, label, and dir properties', () => {
		for (const lang of SUPPORTED_LANGUAGES) {
			expect(lang.code).toBeTruthy();
			expect(lang.label).toBeTruthy();
			expect(['ltr', 'rtl']).toContain(lang.dir);
		}
	});

	it('all language codes are unique', () => {
		const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
		expect(new Set(codes).size).toBe(codes.length);
	});

	it('contains the expected language codes', () => {
		const codes = SUPPORTED_LANGUAGES.map((l) => l.code);
		expect(codes).toContain('en');
		expect(codes).toContain('fr');
		expect(codes).toContain('de');
		expect(codes).toContain('es');
		expect(codes).toContain('it');
		expect(codes).toContain('pt');
		expect(codes).toContain('ar');
	});

	it('Arabic has RTL direction', () => {
		const arabic = SUPPORTED_LANGUAGES.find((l) => l.code === 'ar');
		expect(arabic?.dir).toBe('rtl');
	});

	it('non-Arabic languages have LTR direction', () => {
		const ltrLanguages = SUPPORTED_LANGUAGES.filter((l) => l.code !== 'ar');
		for (const lang of ltrLanguages) {
			expect(lang.dir).toBe('ltr');
		}
	});

	it('SUPPORTED_CODES set matches the languages array', () => {
		expect(SUPPORTED_CODES.size).toBe(7);
		for (const lang of SUPPORTED_LANGUAGES) {
			expect(SUPPORTED_CODES.has(lang.code)).toBe(true);
		}
	});
});
