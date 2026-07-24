import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright config for packages/triage-web's first browser-level E2E suite
 * (contracts/playwright-coverage.md). Runs against a production build via
 * `vite preview` (not the dev server) to avoid HMR-related flakiness and to
 * exercise real SSR output.
 */
export default defineConfig({
	testDir: 'tests/e2e',
	fullyParallel: true,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 2 : 0,
	reporter: 'html',
	use: {
		baseURL: 'http://localhost:4173',
		trace: 'on-first-retry'
	},
	webServer: {
		command: './node_modules/.bin/vite build && ./node_modules/.bin/vite preview --port 4173',
		url: 'http://localhost:4173/form-scan/de',
		reuseExistingServer: !process.env.CI,
		timeout: 120_000
	},
	projects: [
		{
			name: 'mobile',
			use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 } }
		},
		{
			name: 'desktop',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } }
		}
	]
});
