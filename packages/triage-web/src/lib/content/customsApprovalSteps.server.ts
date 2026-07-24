import { getContentReader } from './keystaticReader';
import { createContentCache } from './contentCache';
import { sanitizeHtml } from './sanitizeHtml';

export interface CustomsApprovalStep {
	heading: Record<string, string>;
	description: Record<string, string>;
	animationPath?: string;
	imageSrc?: string;
	referenceImageSrc?: string;
	referenceImageLabel?: Record<string, string>;
}

interface RawStep {
	heading: Record<string, string>;
	description: Record<string, string>;
	animationPath?: string | null;
	image?: string | null;
	referenceImage?: string | null;
	referenceImageLabel?: Record<string, string> | null;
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

function mapStep(raw: RawStep): CustomsApprovalStep {
	return {
		heading: sanitizeRecord(raw.heading),
		description: sanitizeRecord(raw.description),
		animationPath: raw.animationPath ?? undefined,
		imageSrc: raw.image ?? undefined,
		referenceImageSrc: raw.referenceImage ?? undefined,
		referenceImageLabel: raw.referenceImageLabel ?? undefined
	};
}

async function fetchFromReader(): Promise<CustomsApprovalStepsEntry[]> {
	const reader = getContentReader();
	const entries = await reader.collections.customsApprovalSteps.all();
	return entries.map(
		({ entry }: { entry: { locationCode: string; steps: RawStep[] } }) => ({
			locationCode: entry.locationCode,
			steps: entry.steps.map(mapStep)
		})
	);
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
