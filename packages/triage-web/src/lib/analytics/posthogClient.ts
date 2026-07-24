import posthog from 'posthog-js';
import { browser } from '$app/environment';
import { PUBLIC_POSTHOG_KEY, PUBLIC_POSTHOG_HOST } from '$env/static/public';

let initialized = false;

/**
 * Initializes the anonymous, cookie-less PostHog client (FR-058, research.md
 * Decision 6). Browser-only and idempotent; safe to call unconditionally
 * from the root layout. Never calls `posthog.identify()`.
 */
export function initAnalytics(): void {
	if (!browser || initialized || !PUBLIC_POSTHOG_KEY) return;

	posthog.init(PUBLIC_POSTHOG_KEY, {
		api_host: PUBLIC_POSTHOG_HOST,
		persistence: 'memory',
		autocapture: false,
		capture_pageview: false,
		disable_session_recording: true
	});
	initialized = true;
}

/** Exposed for `track.ts` to no-op until initialization has completed. */
export function isAnalyticsInitialized(): boolean {
	return initialized;
}
