import { test, expect } from '@playwright/test';

const VALID_COUNTRY = 'de';

test.describe('Welcome / Language selection', () => {
	test('renders the welcome screen with expected content', async ({ page }) => {
		await page.goto(`/form-scan/${VALID_COUNTRY}`);
		await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
		await expect(page.getByRole('button', { name: /continue|start/i })).toBeVisible();
	});

	test('opening the language sheet lists all supported languages', async ({ page }) => {
		await page.goto(`/form-scan/${VALID_COUNTRY}`);
		await page.getByRole('button', { name: /language/i }).click();

		const listbox = page.getByRole('listbox');
		await expect(listbox).toBeVisible();

		const expectedLabels = ['English', 'Français', 'Deutsch', 'Español', 'Italiano', 'Português', 'العربية'];
		for (const label of expectedLabels) {
			await expect(listbox.getByText(label, { exact: true })).toBeVisible();
		}
	});

	test('selecting a language updates document lang/dir and persists across reload', async ({ page }) => {
		await page.goto(`/form-scan/${VALID_COUNTRY}`);
		await page.getByRole('button', { name: /language/i }).click();
		await page.getByRole('option', { name: 'العربية' }).click();

		await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
		await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
		await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
	});

	test('visual regression: welcome screen and open language sheet', async ({ page }) => {
		await page.goto(`/form-scan/${VALID_COUNTRY}`);
		await expect(page).toHaveScreenshot('welcome-screen.png');

		await page.getByRole('button', { name: /language/i }).click();
		await expect(page.getByRole('listbox')).toBeVisible();
		await expect(page).toHaveScreenshot('welcome-screen-language-sheet.png');
	});
});
