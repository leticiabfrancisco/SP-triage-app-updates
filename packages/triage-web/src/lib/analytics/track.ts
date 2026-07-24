import posthog from 'posthog-js';
import { browser } from '$app/environment';
import { isAnalyticsInitialized } from './posthogClient';
import type { FlowEventName } from './events';

/**
 * The only call site in the app that touches `posthog.capture(...)` (FR-053).
 * Fails safe in every way: no-ops during SSR, no-ops if `initAnalytics()`
 * hasn't completed, and swallows any synchronous throw from the SDK (e.g. an
 * ad blocker) so analytics can never break the shopper-facing flow (FR-055,
 * SC-022).
 */
export function track(eventName: FlowEventName, properties?: Record<string, string>): void {
	if (!browser || !isAnalyticsInitialized()) return;

	try {
		posthog.capture(eventName, properties);
	} catch {
		// Intentionally swallowed — analytics must never break the shopper flow.
	}
}
