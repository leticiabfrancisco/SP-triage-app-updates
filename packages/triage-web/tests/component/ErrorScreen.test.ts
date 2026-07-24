import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/svelte';
import { axe } from 'vitest-axe';
import ErrorScreen from '$lib/components/ErrorScreen.svelte';

describe('ErrorScreen component', () => {
	it('renders error heading, message, and retailer guidance', () => {
		const { getByRole, getByText } = render(ErrorScreen);

		expect(getByRole('heading', { level: 1 })).toHaveTextContent('This link is invalid');
		expect(getByText("The link you followed doesn't match a supported country.")).toBeInTheDocument();
		expect(getByText('Please contact the retailer for a valid link.')).toBeInTheDocument();
	});

	it('has role="alert" for screen reader announcement', () => {
		const { container } = render(ErrorScreen);
		expect(container.querySelector('[role="alert"]')).toBeInTheDocument();
	});

	it('passes axe accessibility check', async () => {
		const { container } = render(ErrorScreen);
		const results = await axe(container);
		expect(results).toHaveNoViolations();
	});
});
