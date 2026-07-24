import { writable, derived } from 'svelte/store';
import { detectLanguage } from './detection';
import { getLanguage, SUPPORTED_LANGUAGES } from './languages';
import type { TranslationBundle } from './translations/en';
import { en } from './translations/en';
import { fr } from './translations/fr';
import { de } from './translations/de';
import { es } from './translations/es';
import { it } from './translations/it';
import { pt } from './translations/pt';
import { ar } from './translations/ar';

const STORAGE_KEY = 'triage-web-lang';

const bundles: Record<string, TranslationBundle> = { en, fr, de, es, it, pt, ar };

function safeSetItem(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		// Graceful degradation: localStorage unavailable
	}
}

export const currentLang = writable<string>(detectLanguage());

export function setLanguage(code: string): void {
	currentLang.set(code);
	safeSetItem(STORAGE_KEY, code);

	// Announce to screen readers
	if (typeof document !== 'undefined') {
		const announcement = document.getElementById('lang-announcement');
		const lang = getLanguage(code);
		if (announcement && lang) {
			announcement.textContent = lang.label;
		}
	}
}

export const t = derived(currentLang, ($lang) => {
	return bundles[$lang] || en;
});

export const direction = derived(currentLang, ($lang) => {
	const lang = getLanguage($lang);
	return lang?.dir || 'ltr';
});

export { SUPPORTED_LANGUAGES };
