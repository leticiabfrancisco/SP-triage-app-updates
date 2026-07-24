import { test, expect } from '@playwright/test';

const VALID_COUNTRY = 'de';

// Local dev has no seeded Keystatic content (contracts/playwright-coverage.md),
// so these specs run against STATIC_CUSTOMS_APPROVAL_FALLBACK /
// STATIC_ROUTING_OUTCOME_FALLBACK, neither of which include bold/rich-text
// markup, multiple sub-steps, or an animation/image path. Those regression
// guards (FR-003/FR-004 sanitized `<strong>`, no-carousel numbered rendering,
// FR-007/FR-007c placeholder cascade, FR-005/FR-006 image bounding box) are
// covered instead by the component-level test suite
// (tests/component/InstructionsScreen.test.ts, StepMedia.test.ts,
// LottieBlock.test.ts, DotLottieBlock.test.ts), which can inject that content
// directly as props/fixtures.

test.describe('Instructions', () => {
	// Instructions is guarded (src/lib/flow/guards.ts): reaching it directly
	// requires completed Country of Purchase + Trip Details steps, so each
	// test seeds sessionStorage via an init script (runs before SvelteKit's
	// load functions) rather than exercising the full multi-screen flow.
	async function seedCompletedFlow(page: import('@playwright/test').Page) {
		await page.addInitScript(() => {
			sessionStorage.setItem(
				'triage-web-flow',
				JSON.stringify({
					countryOfPurchase: 'de',
					departureCountry: 'de',
					departureCountryManuallySet: true,
					departureLocation: 'fra-airport',
					departureDate: '2026-08-01'
				})
			);
		});
	}

	test('renders the current step heading and description, with every numbered step visible and no carousel controls', async ({
		page
	}) => {
		await seedCompletedFlow(page);
		await page.goto(`/form-scan/${VALID_COUNTRY}/instructions`);
		await expect(page.getByRole('heading', { level: 1, name: 'What to do next' })).toBeVisible();
		const numberedSteps = page.locator('.numbered-step');
		await expect(numberedSteps).toHaveCount(2);
		await expect(numberedSteps.first()).toBeVisible();
		await expect(numberedSteps.last()).toBeVisible();
		await expect(page.locator('[aria-roledescription="carousel"]')).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Next' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Previous' })).toHaveCount(0);
	});


	test('"Start Again" clears flow state and navigates to the country-of-purchase screen', async ({ page }) => {
		await seedCompletedFlow(page);
		await page.goto(`/form-scan/${VALID_COUNTRY}/instructions`);
		await page.getByRole('button', { name: /start again/i }).click();

		await expect(page).toHaveURL(`/form-scan/${VALID_COUNTRY}/country-of-purchase`);

		const stored = await page.evaluate(() => sessionStorage.getItem('triage-web-flow'));
		expect(stored).not.toBeNull();
		expect(JSON.parse(stored ?? '{}')).toEqual({
			countryOfPurchase: null,
			departureCountry: null,
			departureCountryManuallySet: false,
			departureLocation: null,
			departureDate: null
		});
	});

	test('visual regression: instructions screen (default step)', async ({ page }) => {
		await seedCompletedFlow(page);
		await page.goto(`/form-scan/${VALID_COUNTRY}/instructions`);
		await expect(page).toHaveScreenshot('instructions-screen.png');
	});
});
