export interface SupportedLanguage {
	code: string;
	label: string;
	dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
	{ code: 'en', label: 'English', dir: 'ltr' },
	{ code: 'fr', label: 'Français', dir: 'ltr' },
	{ code: 'de', label: 'Deutsch', dir: 'ltr' },
	{ code: 'es', label: 'Español', dir: 'ltr' },
	{ code: 'it', label: 'Italiano', dir: 'ltr' },
	{ code: 'pt', label: 'Português', dir: 'ltr' },
	{ code: 'ar', label: 'العربية', dir: 'rtl' }
];

export const SUPPORTED_CODES = new Set(SUPPORTED_LANGUAGES.map((l) => l.code));

export function isSupportedLanguage(code: string): boolean {
	return SUPPORTED_CODES.has(code);
}

export function getLanguage(code: string): SupportedLanguage | undefined {
	return SUPPORTED_LANGUAGES.find((l) => l.code === code);
}
