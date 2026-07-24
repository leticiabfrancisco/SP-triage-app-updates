import { SUPPORTED_CODES } from './languages';

const STORAGE_KEY = 'triage-web-lang';

function safeGetItem(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

export function detectLanguage(): string {
	// Priority 1: localStorage
	const stored = safeGetItem(STORAGE_KEY);
	if (stored && SUPPORTED_CODES.has(stored)) {
		return stored;
	}

	// Priority 2: navigator.languages
	if (typeof navigator !== 'undefined' && navigator.languages) {
		for (const lang of navigator.languages) {
			const base = lang.split('-')[0].toLowerCase();
			if (SUPPORTED_CODES.has(base)) {
				return base;
			}
		}
	}

	// Priority 3: fallback
	return 'en';
}
