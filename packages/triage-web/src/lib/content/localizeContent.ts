/**
 * Resolves a per-language text record to the current language's value,
 * falling back to English when the current language's translation is
 * missing (FR-057). Used for CMS-managed content, which stores per-language
 * objects rather than flowing through the static translation bundles.
 */
export function localizeContent(record: Record<string, string>, lang: string): string {
	return record[lang] || record.en;
}
