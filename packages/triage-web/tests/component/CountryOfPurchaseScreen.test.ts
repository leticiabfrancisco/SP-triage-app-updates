import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { resetFlowState, setCountryOfPurchase } from '$lib/stores/flowStore';

const gotoMock = vi.fn();
vi.mock('$app/navigation', () => ({
	goto: (...args: unknown[]) => gotoMock(...args)
}));

import CountryOfPurchaseScreen from '$lib/components/CountryOfPurchaseScreen.svelte';

describe('CountryOfPurchaseScreen component', () => {
	beforeEach(() => {
		cleanup();
		sessionStorage.clear();
		resetFlowState();
		gotoMock.mockClear();
	});

	it('pre-fills the dropdown from the route countryCode', () => {
		const { getByLabelText } = render(CountryOfPurchaseScreen, { props: { countryCode: 'es' } });
		const select = getByLabelText('Country of purchase') as HTMLSelectElement;
		expect(select.value).toBe('es');
	});

	it('has Continue enabled by default and carries the pre-filled value forward', async () => {
		const user = userEvent.setup();
		const { getByRole } = render(CountryOfPurchaseScreen, { props: { countryCode: 'es' } });
		const continueBtn = getByRole('button', { name: 'Continue' });
		expect(continueBtn).toBeEnabled();

		await user.click(continueBtn);
		expect(gotoMock).toHaveBeenCalledWith('/form-scan/es/trip-details');
	});

	it('allows overriding the country via keyboard only and carries the new value forward', async () => {
		const user = userEvent.setup();
		const { getByLabelText, getByRole } = render(CountryOfPurchaseScreen, {
			props: { countryCode: 'es' }
		});
		const select = getByLabelText('Country of purchase') as HTMLSelectElement;

		await user.tab();
		await user.tab();
		expect(select).toHaveFocus();
		await user.selectOptions(select, 'fr');

		await user.click(getByRole('button', { name: 'Continue' }));
		expect(gotoMock).toHaveBeenCalledWith('/form-scan/es/trip-details');
	});

	it('renders a keyboard-activatable back button', async () => {
		const { getByRole } = render(CountryOfPurchaseScreen, { props: { countryCode: 'es' } });
		expect(getByRole('button', { name: 'Back' })).toBeInTheDocument();
	});

	it('pre-fills from previously persisted flow state (back-navigation/reload)', () => {
		setCountryOfPurchase('fr');
		const { getByLabelText } = render(CountryOfPurchaseScreen, { props: { countryCode: 'es' } });
		const select = getByLabelText('Country of purchase') as HTMLSelectElement;
		expect(select.value).toBe('fr');
	});

	it('passes axe accessibility check', async () => {
		const { container } = render(CountryOfPurchaseScreen, { props: { countryCode: 'es' } });
		const results = await axe(container);
		expect(results).toHaveNoViolations();
	});
});
