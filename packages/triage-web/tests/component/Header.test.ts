import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import { axe } from 'vitest-axe';
import Header from '$lib/components/Header.svelte';

describe('Header component', () => {
	it('renders logo with alt text', () => {
		const { container } = render(Header);

		const logo = container.querySelector('[role="img"]');
		expect(logo).toBeInTheDocument();
		expect(logo?.getAttribute('aria-label')).toBe('Shopper Portal from Planet');
	});

	it('passes axe accessibility check', async () => {
		const { container } = render(Header);
		const results = await axe(container, {
			rules: {
				// Disable landmark-no-duplicate-banner: test isolation artifact from multiple renders
				'landmark-no-duplicate-banner': { enabled: false }
			}
		});
		expect(results).toHaveNoViolations();
	});
});
