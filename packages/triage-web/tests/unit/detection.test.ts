import { describe, it, expect, vi, beforeEach } from 'vitest';
import { detectLanguage } from '$lib/i18n/detection';

describe('Language detection', () => {
	beforeEach(() => {
		localStorage.clear();
	});

	it('detects first supported language from navigator.languages', () => {
		Object.defineProperty(navigator, 'languages', {
			value: ['ja', 'fr', 'en'],
			configurable: true
		});
		const result = detectLanguage();
		expect(result).toBe('fr');
	});

	it('normalizes locale codes to base codes (en-US → en)', () => {
		Object.defineProperty(navigator, 'languages', {
			value: ['en-US', 'fr-FR'],
			configurable: true
		});
		const result = detectLanguage();
		expect(result).toBe('en');
	});

	it('falls back to en for unsupported languages', () => {
		Object.defineProperty(navigator, 'languages', {
			value: ['ja', 'ko', 'zh'],
			configurable: true
		});
		const result = detectLanguage();
		expect(result).toBe('en');
	});

	it('reads from localStorage first (priority 1)', () => {
		localStorage.setItem('triage-web-lang', 'de');
		Object.defineProperty(navigator, 'languages', {
			value: ['fr', 'en'],
			configurable: true
		});
		const result = detectLanguage();
		expect(result).toBe('de');
	});

	it('ignores invalid localStorage value', () => {
		localStorage.setItem('triage-web-lang', 'xx');
		Object.defineProperty(navigator, 'languages', {
			value: ['es', 'en'],
			configurable: true
		});
		const result = detectLanguage();
		expect(result).toBe('es');
	});

	it('handles empty navigator.languages', () => {
		Object.defineProperty(navigator, 'languages', {
			value: [],
			configurable: true
		});
		const result = detectLanguage();
		expect(result).toBe('en');
	});
});
