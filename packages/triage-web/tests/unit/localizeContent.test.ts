import { describe, it, expect } from 'vitest';
import { localizeContent } from '$lib/content/localizeContent';

describe('localizeContent', () => {
	it('returns the value for the requested language when present', () => {
		expect(localizeContent({ en: 'Hello', fr: 'Bonjour' }, 'fr')).toBe('Bonjour');
	});

	it('falls back to English when the requested language is missing', () => {
		expect(localizeContent({ en: 'Hello' }, 'de')).toBe('Hello');
	});

	it('falls back to English when the requested language value is an empty string', () => {
		expect(localizeContent({ en: 'Hello', es: '' }, 'es')).toBe('Hello');
	});
});
