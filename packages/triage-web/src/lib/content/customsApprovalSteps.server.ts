import { loadCollection } from './yamlReader';
import { customsApprovalStepsFileSchema } from './schemas/customsApprovalSteps';
import type { CustomsApprovalStepsFile, CustomsApprovalStepsEntry as SchemaEntry } from './schemas/customsApprovalSteps';
import { createContentCache } from './contentCache';
import { sanitizeHtml } from './sanitizeHtml';

const LOCALES = ['en', 'fr', 'de', 'es', 'it', 'pt', 'ar'] as const;

export interface CustomsApprovalStep {
	heading: Record<string, string>;
	description: Record<string, string>;
	animationPath?: string;
	imageSrc?: string;
	referenceImageSrc?: string;
	referenceImageLabel?: Record<string, string>;
}

interface CustomsApprovalStepsEntry {
	locationCode: string;
	steps: CustomsApprovalStep[];
}

const CACHE_TTL_MS = 4 * 60 * 1000;
const cache = createContentCache<CustomsApprovalStepsEntry[]>(CACHE_TTL_MS);

/**
 * Static fallback (FR-048) — a single generic step, used when the CMS has
 * never been successfully reached or no entry exists yet for a location.
 */
export const STATIC_CUSTOMS_APPROVAL_FALLBACK: CustomsApprovalStep[] = [
	{
		heading: { en: 'Get customs approval' },
		description: {
			en: 'Before you can claim your refund, your Tax Free form needs customs approval.'
		}
	}
];

function sanitizeRecord(record: Record<string, string>): Record<string, string> {
	return Object.fromEntries(
		Object.entries(record).map(([lang, value]) => [lang, sanitizeHtml(value)])
	);
}

/** Collects a step's per-locale value for a translatable field across all locales present in the file. */
function localeRecord(
	file: CustomsApprovalStepsFile,
	stepIndex: number,
	field: 'heading' | 'description' | 'referenceImageLabel'
): Record<string, string> | undefined {
	const record: Record<string, string> = {};
	for (const locale of LOCALES) {
		const value = file[locale].steps[stepIndex][field];
		if (value != null) record[locale] = value;
	}
	return Object.keys(record).length > 0 ? record : undefined;
}

function mapFile(file: CustomsApprovalStepsFile): CustomsApprovalStepsEntry {
	const defaultEntry = file.en;
	return {
		locationCode: defaultEntry.locationCode,
		steps: defaultEntry.steps.map((step: SchemaEntry['steps'][number], index: number) => ({
			heading: sanitizeRecord(localeRecord(file, index, 'heading') ?? {}),
			description: sanitizeRecord(localeRecord(file, index, 'description') ?? {}),
			animationPath: step.animationPath ?? undefined,
			imageSrc: step.image ?? undefined,
			referenceImageSrc: step.referenceImage ?? undefined,
			referenceImageLabel: localeRecord(file, index, 'referenceImageLabel')
		}))
	};
}

async function fetchFromReader(): Promise<CustomsApprovalStepsEntry[]> {
	const files = await loadCollection('customs-approval-steps', customsApprovalStepsFileSchema);
	return files.map(mapFile);
}

/**
 * Returns the Customs Approval sub-steps for the given departure location
 * code, cached with a TTL under 5 minutes. Falls back to the last cached
 * result, then to a generic static step, on any reader error or missing
 * entry (FR-048) — never throws.
 */
export async function getCustomsApprovalSteps(locationCode: string): Promise<CustomsApprovalStep[]> {
	let entries: CustomsApprovalStepsEntry[];
	try {
		entries = await cache.getOrFetch(fetchFromReader);
	} catch {
		return STATIC_CUSTOMS_APPROVAL_FALLBACK;
	}

	const match = entries.find((e) => e.locationCode === locationCode);
	return match ? match.steps : STATIC_CUSTOMS_APPROVAL_FALLBACK;
}
