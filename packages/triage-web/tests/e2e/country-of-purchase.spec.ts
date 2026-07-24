import { test, expect } from '@playwright/test';

const VALID_COUNTRY = 'de';
const INVALID_COUNTRY = 'us';

test.describe('Country of Purchase', () => {
	test('country selection persists to flowStore and continues to trip-details', async ({ page }) => {
		await page.goto(`/form-scan/${VALID_COUNTRY}/country-of-purchase`);

		const select = page.locator('#country-of-purchase-select');
		await expect(select).toHaveValue(VALID_COUNTRY);

		await select.selectOption('fr');
		await page.getByRole('button', { name: /continue/i }).click();

		await expect(page).toHaveURL(new RegExp(`/form-scan/${VALID_COUNTRY}/trip-details`));

		const stored = await page.evaluate(() => sessionStorage.getItem('triage-web-flow'));
		expect(stored).toContain('"countryOfPurchase":"fr"');
	});

	test('invalid/non-EU-27 country codes are rejected', async ({ page }) => {
		await page.goto(`/form-scan/${INVALID_COUNTRY}`);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		await expect(page.getByRole('button', { name: /continue|start/i })).not.toBeVisible();
	});

	test('visual regression: country of purchase screen', async ({ page }) => {
		await page.goto(`/form-scan/${VALID_COUNTRY}/country-of-purchase`);
		await expect(page).toHaveScreenshot('country-of-purchase-screen.png');
	});
});
