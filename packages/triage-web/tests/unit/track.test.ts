import { describe, it, expect, vi, beforeEach } from 'vitest';

let browserFlag = true;
vi.mock('$app/environment', () => ({
	get browser() {
		return browserFlag;
	}
}));

let initializedFlag = true;
vi.mock('$lib/analytics/posthogClient', () => ({
	isAnalyticsInitialized: () => initializedFlag
}));

const captureMock = vi.fn();
vi.mock('posthog-js', () => ({
	default: {
		capture: (...args: unknown[]) => captureMock(...args)
	}
}));

import { track } from '$lib/analytics/track';

describe('track', () => {
	beforeEach(() => {
		browserFlag = true;
		initializedFlag = true;
		captureMock.mockReset();
	});

	it('calls posthog.capture with the event name and properties', () => {
		track('welcome_viewed', { countryCode: 'es' });
		expect(captureMock).toHaveBeenCalledWith('welcome_viewed', { countryCode: 'es' });
	});

	it('no-ops during SSR (browser is false)', () => {
		browserFlag = false;
		track('welcome_viewed', { countryCode: 'es' });
		expect(captureMock).not.toHaveBeenCalled();
	});

	it('no-ops when analytics has not finished initializing', () => {
		initializedFlag = false;
		track('welcome_viewed', { countryCode: 'es' });
		expect(captureMock).not.toHaveBeenCalled();
	});

	it('never throws when the underlying SDK call throws', () => {
		captureMock.mockImplementation(() => {
			throw new Error('blocked by ad blocker');
		});
		expect(() => track('welcome_viewed', { countryCode: 'es' })).not.toThrow();
	});
});
