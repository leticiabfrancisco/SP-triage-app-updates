import { describe, it, expect, beforeEach } from 'vitest';
import { get } from 'svelte/store';
import { currentLang, setLanguage, t, direction } from '$lib/i18n/store';

describe('Language store', () => {
	beforeEach(() => {
		localStorage.clear();
		// Reset store to default
		setLanguage('en');
	});

	it('initializes with a valid language code', () => {
		const lang = get(currentLang);
		expect(['en', 'fr', 'de', 'es', 'it', 'pt', 'ar']).toContain(lang);
	});

	it('provides current language reactively', () => {
		setLanguage('fr');
		expect(get(currentLang)).toBe('fr');
	});

	it('exposes translation strings for current language', () => {
		setLanguage('en');
		const translations = get(t);
		expect(translations['welcome.heading']).toBe('Get ready to complete your Tax Free refund');
	});

	it('changes translation bundle when language changes', () => {
		setLanguage('fr');
		const translations = get(t);
		expect(translations['welcome.cta']).toBe('Commencer');
	});

	it('provides direction based on language', () => {
		setLanguage('en');
		expect(get(direction)).toBe('ltr');
		setLanguage('ar');
		expect(get(direction)).toBe('rtl');
	});

	it('persists selection to localStorage', () => {
		setLanguage('de');
		expect(localStorage.getItem('triage-web-lang')).toBe('de');
	});

	it('reads from localStorage on init', async () => {
		localStorage.setItem('triage-web-lang', 'it');
		// Verify detectLanguage reads from localStorage
		const { detectLanguage } = await import('$lib/i18n/detection');
		expect(detectLanguage()).toBe('it');
	});

	it('degrades gracefully when localStorage throws', () => {
		const originalSetItem = Storage.prototype.setItem;
		Storage.prototype.setItem = () => {
			throw new Error('QuotaExceededError');
		};

		// Should not throw
		expect(() => setLanguage('es')).not.toThrow();
		expect(get(currentLang)).toBe('es');

		Storage.prototype.setItem = originalSetItem;
	});
});
