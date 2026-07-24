import { getContentReader } from './keystaticReader';
import { createContentCache } from './contentCache';
import { sanitizeHtml } from './sanitizeHtml';
import type { RoutingDecision } from '$lib/trip/routing';

export interface RoutingOutcomeContent {
	heading: Record<string, string>;
	body: Record<string, string>;
	shopperPortalUrl?: string;
	animationPath?: string;
	imageSrc?: string;
}

interface RawEntry {
	outcome: RoutingDecision;
	heading: Record<string, string>;
	body: Record<string, string>;
	shopperPortalUrl?: string | null;
	animationPath?: string | null;
	image?: string | null;
}

const CACHE_TTL_MS = 4 * 60 * 1000;
const cache = createContentCache<Record<RoutingDecision, RoutingOutcomeContent>>(CACHE_TTL_MS);

/** Static fallback (FR-048) — used when the CMS has never been successfully reached. */
export const STATIC_ROUTING_OUTCOME_FALLBACK: Record<RoutingDecision, RoutingOutcomeContent> = {
	'digital-customs': {
		heading: { en: 'Digital customs validation' },
		body: { en: 'Your country supports digital customs — no stamp or mailing is required.' }
	},
	'send-to-planet': {
		heading: { en: 'Send your form to Planet' },
		body: {
			en: 'Mail your stamped Tax Free form to Planet using the prepaid envelope provided by the retailer.'
		}
	}
};

function sanitizeRecord(record: Record<string, string>): Record<string, string> {
	return Object.fromEntries(
		Object.entries(record).map(([lang, value]) => [lang, sanitizeHtml(value)])
	);
}

function mapEntry(raw: RawEntry): RoutingOutcomeContent {
	return {
		heading: sanitizeRecord(raw.heading),
		body: sanitizeRecord(raw.body),
		shopperPortalUrl: raw.shopperPortalUrl ?? undefined,
		animationPath: raw.animationPath ?? undefined,
		imageSrc: raw.image ?? undefined
	};
}

async function fetchFromReader(): Promise<Record<RoutingDecision, RoutingOutcomeContent>> {
	const reader = getContentReader();
	const entries = await reader.collections.routingOutcomeContent.all();
	const byOutcome = {} as Record<RoutingDecision, RoutingOutcomeContent>;
	for (const { entry } of entries as { entry: RawEntry }[]) {
		byOutcome[entry.outcome] = mapEntry(entry);
	}
	return byOutcome;
}

/**
 * Returns the shared Routing Outcome content for the given outcome, cached
 * with a TTL under 5 minutes. Falls back to the last cached value, then to
 * static content, on any reader error or missing entry (FR-048) — never throws.
 */
export async function getRoutingOutcomeContent(
	outcome: RoutingDecision
): Promise<RoutingOutcomeContent> {
	let byOutcome: Record<RoutingDecision, RoutingOutcomeContent>;
	try {
		byOutcome = await cache.getOrFetch(fetchFromReader);
	} catch {
		return STATIC_ROUTING_OUTCOME_FALLBACK[outcome];
	}

	return byOutcome[outcome] ?? STATIC_ROUTING_OUTCOME_FALLBACK[outcome];
}
