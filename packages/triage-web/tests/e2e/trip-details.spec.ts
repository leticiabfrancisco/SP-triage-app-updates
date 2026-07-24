import { test, expect } from '@playwright/test';

const VALID_COUNTRY = 'de';

// Trip Details is guarded (src/lib/flow/guards.ts): reaching it directly
// requires a completed Country of Purchase step, so each test seeds
// sessionStorage via an init script (runs before SvelteKit's load functions)
// rather than exercising the full multi-screen flow.
async function seedCountryOfPurchase(page: import('@playwright/test').Page) {
	await page.addInitScript(() => {
		sessionStorage.setItem(
			'triage-web-flow',
			JSON.stringify({
				countryOfPurchase: 'de',
				departureCountry: null,
				departureCountryManuallySet: false,
				departureLocation: null,
				departureDate: null
			})
		);
	});
}

test.describe('Trip Details', () => {
	test('departure location dropdown populated from static fallback content', async ({ page }) => {
		await seedCountryOfPurchase(page);
		await page.goto(`/form-scan/${VALID_COUNTRY}/trip-details`);

		const locationSelect = page.locator('#departure-location-select');
		await expect(locationSelect).toBeEnabled();
		await expect(locationSelect.locator('option[value="fra-airport"]')).toHaveText('Frankfurt Airport');
	});

	test('date input accepts a valid date and submitting navigates to Instructions', async ({ page }) => {
		await seedCountryOfPurchase(page);
		await page.goto(`/form-scan/${VALID_COUNTRY}/trip-details`);

		await page.locator('#departure-location-select').selectOption('fra-airport');
		await page.locator('#departure-date-input').fill('2026-08-01');

		const continueButton = page.getByRole('button', { name: /continue/i });
		await expect(continueButton).toBeEnabled();
		await continueButton.click();

		await expect(page).toHaveURL(new RegExp(`/form-scan/${VALID_COUNTRY}/instructions`));
	});

	test('visual regression: trip details screen', async ({ page }) => {
		await seedCountryOfPurchase(page);
		await page.goto(`/form-scan/${VALID_COUNTRY}/trip-details`);
		await expect(page).toHaveScreenshot('trip-details-screen.png');
	});
});

