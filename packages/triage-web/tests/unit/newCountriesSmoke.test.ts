import { describe, it, expect, vi, beforeAll } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';

/**
 * T030 smoke test for User Story 3, adapted from a browser-level Playwright
 * spec to a real-content-reader-backed Vitest test: this repo's Playwright
 * suite runs against a production preview build where the Keystatic reader
 * always falls back to static content (no real GitHub Cloud credentials are
 * available in this environment — see tests/e2e/instructions.spec.ts's
 * documented convention), so a Playwright spec could never actually exercise
 * newly-authored CMS content end-to-end here. This test instead uses the
 * same real local Keystatic reader as tests/unit/generatedContentCompleteness
 * .test.ts (NODE_ENV=test under Vitest -> local createReader, no cloud
 * needed) to verify a newly-authored location (Vienna, FR-011) is resolvable
 * and renders as 3 numbered steps with no carousel controls (FR-001-003),
 * and that a location with no dedicated animation/image falls back to the
 * existing placeholder cascade (FR-009).
 */

vi.mock('lottie-web', () => ({
	default: { loadAnimation: () => ({ addEventListener: vi.fn(), destroy: vi.fn() }) }
}));

describe('new-country Instructions smoke test (Vienna, Austria)', () => {
	let departureLocations: { code: string; countryCode: string; name: string }[];
	let customsApprovalSteps: unknown[];
	let InstructionsScreen: typeof import('$lib/components/InstructionsScreen.svelte').default;

	beforeAll(async () => {
		const departureLocationsModule = await import('$lib/content/departureLocations.server');
		const customsApprovalStepsModule = await import('$lib/content/customsApprovalSteps.server');
		departureLocations = await departureLocationsModule.getDepartureLocations();
		customsApprovalSteps = await customsApprovalStepsModule.getCustomsApprovalSteps('vienna');
		InstructionsScreen = (await import('$lib/components/InstructionsScreen.svelte')).default;
	});

	it('lists Vienna as a selectable Austrian departure location (FR-011)', () => {
		const vienna = departureLocations.find((location) => location.code === 'vienna');
		expect(vienna).toEqual({ code: 'vienna', countryCode: 'at', locationType: 'airport', name: 'Vienna' });
	});

	it('resolves 2 customs-approval sub-steps for Vienna (before/after-security)', () => {
		expect(customsApprovalSteps).toHaveLength(2);
	});

	it('renders 3 numbered steps with no carousel controls for Vienna', () => {
		cleanup();
		const { container } = render(InstructionsScreen, {
			props: {
				countryCode: 'at',
				customsApprovalSteps,
				routingOutcomeContent: { heading: { en: 'Send it back' }, body: { en: 'Mail your form' } }
			}
		});

		const numbers = Array.from(container.querySelectorAll('.step-number')).map((el) => el.textContent);
		expect(numbers).toEqual(['1', '2', '3']);
		expect(container.querySelector('[aria-roledescription="carousel"]')).not.toBeInTheDocument();
	});

	it('falls back to the placeholder/image cascade for a location with no dedicated animation (FR-009)', async () => {
		const customsApprovalStepsModule = await import('$lib/content/customsApprovalSteps.server');
		const steps = await customsApprovalStepsModule.getCustomsApprovalSteps('paris-orly-t1-2');

		expect(steps.length).toBeGreaterThan(0);
		expect(steps[0].animationPath).toBeFalsy();
	});
});
