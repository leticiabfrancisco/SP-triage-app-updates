import { describe, it, expect, beforeAll } from 'vitest';
import { getContentReader } from '$lib/content/keystaticReader';
import { localizeContent } from '$lib/content/localizeContent';
import { SUPPORTED_LANGUAGES } from '$lib/i18n/languages';

/**
 * T029 (FR-010/SC-003): loads every newly-generated (non-Spain)
 * departureLocations/customsApprovalSteps entry from the real local content/
 * directory and asserts that, for each of the 7 supported languages,
 * heading resolves to non-empty text via the existing English-fallback
 * convention (localizeContent). Keystatic's schema always yields all 7
 * language keys (empty string for a locale the source data never had, e.g.
 * `it`'s concierge.json omits Finland/Greece/Denmark) — `localizeContent`'s
 * `record[lang] || record.en` fallback already resolves those to English,
 * so English (`en`) being present/non-empty is the one true completeness
 * requirement. `description` MAY be legitimately empty for every locale on a
 * given step (e.g. Rome Fiumicino T3, the generic "other" locations,
 * pre-existing Spain `other-es`) when the full instruction lives in
 * `heading` instead — the script does not synthesize placeholder text, so
 * this is an accepted source-data characteristic, not a gap.
 */
describe('generated content completeness (non-Spain countries)', () => {
	let spainLocationCodes: Set<string>;
	let customsApprovalEntries: { entry: { locationCode: string; steps: unknown[] } }[];

	beforeAll(async () => {
		const reader = getContentReader();
		const departureLocationEntries = await reader.collections.departureLocations.all();
		const spainEntry = departureLocationEntries.find(({ entry }) => entry.country === 'es');
		spainLocationCodes = new Set(
			(spainEntry?.entry.locations ?? []).map((location: { code: string }) => location.code)
		);
		customsApprovalEntries = await reader.collections.customsApprovalSteps.all();
	});

	it('finds at least one non-Spain generated location (sanity check the fixture loaded)', () => {
		const nonSpainEntries = customsApprovalEntries.filter(
			({ entry }) => !spainLocationCodes.has(entry.locationCode)
		);
		expect(nonSpainEntries.length).toBeGreaterThan(0);
	});

	it('resolves a non-empty heading for every language via English fallback', () => {
		const nonSpainEntries = customsApprovalEntries.filter(
			({ entry }) => !spainLocationCodes.has(entry.locationCode)
		);

		for (const { entry } of nonSpainEntries) {
			for (const step of entry.steps as { heading: Record<string, string>; description: Record<string, string> }[]) {
				for (const { code: lang } of SUPPORTED_LANGUAGES) {
					expect(localizeContent(step.heading, lang), `heading[${lang}] for ${entry.locationCode}`).toBeTruthy();
				}
			}
		}
	});
});
