export const EU_27_CODES = new Set([
	'at', 'be', 'bg', 'hr', 'cy', 'cz', 'dk', 'ee', 'fi', 'fr',
	'de', 'gr', 'hu', 'ie', 'it', 'lv', 'lt', 'lu', 'mt', 'nl',
	'pl', 'pt', 'ro', 'sk', 'si', 'es', 'se'
]);

export function isValidEU27(code: string | undefined): boolean {
	if (!code) return false;
	return EU_27_CODES.has(code.toLowerCase());
}
