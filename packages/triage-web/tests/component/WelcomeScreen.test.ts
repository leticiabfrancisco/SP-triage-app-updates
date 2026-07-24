import { describe, it, expect } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import { axe } from 'vitest-axe';
import WelcomeScreen from '$lib/components/WelcomeScreen.svelte';

describe('WelcomeScreen component', () => {
	it('renders heading, subtitle, three benefit items with descriptions, and CTA button', () => {
		cleanup();
		const { getByRole, getByText } = render(WelcomeScreen, {
			props: { countryCode: 'es' }
		});

		expect(getByRole('heading', { level: 1 })).toHaveTextContent('Get ready to complete your Tax Free refund');
		expect(getByText("Just 3 quick steps. We'll guide you through everything.")).toBeInTheDocument();
		expect(getByText('Where you shopped')).toBeInTheDocument();
		expect(getByText('Select the country where you received your Tax Free form.')).toBeInTheDocument();
		expect(getByText('Departure details')).toBeInTheDocument();
		expect(getByText("We'll explain what you need to do before leaving the EU.")).toBeInTheDocument();
		expect(getByText('Next steps')).toBeInTheDocument();
		expect(getByText('Find out what you need for Customs validation.')).toBeInTheDocument();
		expect(getByRole('button', { name: 'Get started' })).toBeInTheDocument();
	});

	it('renders language button when onLanguageClick is provided', () => {
		const { getByRole } = render(WelcomeScreen, {
			props: { countryCode: 'es', onLanguageClick: () => {} }
		});

		expect(getByRole('button', { name: 'Select language' })).toBeInTheDocument();
	});

	it('does not render language button when onLanguageClick is not provided', () => {
		cleanup();
		const { container } = render(WelcomeScreen, {
			props: { countryCode: 'es', onLanguageClick: undefined }
		});

		// Should only have the primary CTA button
		const buttons = container.querySelectorAll('button');
		expect(buttons).toHaveLength(1);
		expect(buttons[0].textContent).toBe('Get started');
	});

	it('passes axe accessibility check', async () => {
		const { container } = render(WelcomeScreen, {
			props: { countryCode: 'es' }
		});
		const results = await axe(container);
		expect(results).toHaveNoViolations();
	});
});
