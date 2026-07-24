import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup, waitFor } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import {
	resetFlowState,
	setCountryOfPurchase,
	setDepartureCountry,
	setDepartureLocation,
	setDepartureDate,
	flowState
} from '$lib/stores/flowStore';
import { get } from 'svelte/store';

const gotoMock = vi.fn();
vi.mock('$app/navigation', () => ({
	goto: (...args: unknown[]) => gotoMock(...args)
}));

const detectDeviceCountryMock = vi.fn();
vi.mock('$lib/geolocation/browserGeolocation', () => ({
	detectDeviceCountry: (...args: unknown[]) => detectDeviceCountryMock(...args)
}));

import TripDetailsScreen from '$lib/components/TripDetailsScreen.svelte';

describe('TripDetailsScreen component', () => {
	beforeEach(() => {
		cleanup();
		sessionStorage.clear();
		resetFlowState();
		gotoMock.mockClear();
		detectDeviceCountryMock.mockReset();
		detectDeviceCountryMock.mockResolvedValue(null);
		setCountryOfPurchase('es');
	});

	it('defaults the departure country from the country of purchase', () => {
		const { getByLabelText } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		const select = getByLabelText('Departure country') as HTMLSelectElement;
		expect(select.value).toBe('es');
	});

	it('cascades the location list to the departure country and clears location on country change', async () => {
		const user = userEvent.setup();
		const { getByLabelText } = render(TripDetailsScreen, { props: { countryCode: 'es' } });

		const locationSelect = getByLabelText('Departure location') as HTMLSelectElement;
		await user.selectOptions(locationSelect, 'madrid-airport');
		expect(locationSelect.value).toBe('madrid-airport');

		const countrySelect = getByLabelText('Departure country') as HTMLSelectElement;
		await user.selectOptions(countrySelect, 'fr');

		expect(get(flowState).departureLocation).toBeNull();
		const optionValues = Array.from(locationSelect.options).map((o) => o.value);
		expect(optionValues).toEqual(expect.arrayContaining(['cdg-airport', 'orly-airport']));
		expect(optionValues).not.toContain('madrid-airport');
	});

	it('persists a manual departure-country override across remounts', async () => {
		const user = userEvent.setup();
		const { getByLabelText, unmount } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		await user.selectOptions(getByLabelText('Departure country') as HTMLSelectElement, 'fr');
		unmount();

		const { getByLabelText: getByLabelText2 } = render(TripDetailsScreen, {
			props: { countryCode: 'es' }
		});
		const select = getByLabelText2('Departure country') as HTMLSelectElement;
		expect(select.value).toBe('fr');
	});

	it('pre-fills all fields from previously persisted flow state (back-navigation/reload)', () => {
		setDepartureCountry('fr', true);
		setDepartureLocation('cdg-airport');
		setDepartureDate('2026-03-10');

		const { getByLabelText, getByRole } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		expect((getByLabelText('Departure country') as HTMLSelectElement).value).toBe('fr');
		expect((getByLabelText('Departure location') as HTMLSelectElement).value).toBe('cdg-airport');
		expect((getByLabelText('Departure date') as HTMLInputElement).value).toBe('2026-03-10');
		expect(getByRole('button', { name: 'Continue' })).toBeEnabled();
	});

	it('preserves departure location when returning from instructions with an automatic country default', () => {
		setDepartureLocation('madrid-airport');
		setDepartureDate('2026-03-10');

		const { getByLabelText, getByRole } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		expect((getByLabelText('Departure country') as HTMLSelectElement).value).toBe('es');
		expect((getByLabelText('Departure location') as HTMLSelectElement).value).toBe('madrid-airport');
		expect((getByLabelText('Departure date') as HTMLInputElement).value).toBe('2026-03-10');
		expect(getByRole('button', { name: 'Continue' })).toBeEnabled();
	});

	it('shows a disabled "No locations available" state for a country with no locations', async () => {
		const user = userEvent.setup();
		const { getByLabelText } = render(TripDetailsScreen, {
			props: { countryCode: 'es' }
		});
		await user.selectOptions(getByLabelText('Departure country') as HTMLSelectElement, 'at');

		const locationSelect = getByLabelText('Departure location') as HTMLSelectElement;
		expect(locationSelect).toBeDisabled();
		expect(getByLabelText('Departure location', { selector: 'select' })).toHaveAccessibleDescription(
			'No locations available'
		);
	});

	it('sets date input bounds to today..+12 months', () => {
		const { getByLabelText } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		const dateInput = getByLabelText('Departure date') as HTMLInputElement;

		const today = new Date();
		const max = new Date(today);
		max.setMonth(max.getMonth() + 12);

		expect(dateInput.min).toBe(today.toISOString().slice(0, 10));
		expect(dateInput.max).toBe(max.toISOString().slice(0, 10));
	});

	it('gates Continue until all three fields are valid, then navigates on click', async () => {
		const user = userEvent.setup();
		const { getByLabelText, getByRole } = render(TripDetailsScreen, {
			props: { countryCode: 'es' }
		});

		const continueBtn = getByRole('button', { name: 'Continue' });
		expect(continueBtn).toBeDisabled();

		await user.selectOptions(getByLabelText('Departure location') as HTMLSelectElement, 'madrid-airport');
		expect(continueBtn).toBeDisabled();

		const dateInput = getByLabelText('Departure date') as HTMLInputElement;
		await user.type(dateInput, '2026-01-15');
		expect(continueBtn).toBeEnabled();

		await user.click(continueBtn);
		expect(gotoMock).toHaveBeenCalledTimes(1);
		const [calledUrl] = gotoMock.mock.calls[0];
		expect(calledUrl.startsWith('/form-scan/es/instructions?')).toBe(true);
		const params = new URL(calledUrl, 'http://localhost').searchParams;
		expect(params.get('location')).toBe('madrid-airport');
		expect(params.get('countryOfPurchase')).toBe('es');
		expect(params.get('departureCountry')).toBe('es');
	});

	it('completes all three fields via keyboard only', async () => {
		const user = userEvent.setup();
		const { getByLabelText, getByRole } = render(TripDetailsScreen, {
			props: { countryCode: 'es' }
		});

		await user.tab(); // back button
		await user.tab(); // departure country
		await user.tab(); // departure location
		const locationSelect = getByLabelText('Departure location') as HTMLSelectElement;
		expect(locationSelect).toHaveFocus();
		await user.selectOptions(locationSelect, 'madrid-airport');

		await user.tab(); // departure date
		const dateInput = getByLabelText('Departure date') as HTMLInputElement;
		expect(dateInput).toHaveFocus();
		await user.type(dateInput, '2026-01-15');

		await user.tab(); // continue button
		const continueBtn = getByRole('button', { name: 'Continue' });
		expect(continueBtn).toHaveFocus();
		expect(continueBtn).toBeEnabled();
	});

	it('renders a keyboard-activatable back button', () => {
		const { getByRole } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		expect(getByRole('button', { name: 'Back' })).toBeInTheDocument();
	});

	it('passes axe accessibility check', async () => {
		const { container } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		const results = await axe(container);
		expect(results).toHaveNoViolations();
	});

	it('renders CMS-mapped locations (plain-string name, locationType) in the dropdown', async () => {
		const user = userEvent.setup();
		const cmsLocations = [
			{ code: 'gva-station', countryCode: 'es', locationType: 'train_station' as const, name: 'Geneva Station' }
		];
		const { getByLabelText } = render(TripDetailsScreen, {
			props: { countryCode: 'es', locations: cmsLocations }
		});

		const locationSelect = getByLabelText('Departure location') as HTMLSelectElement;
		await user.selectOptions(locationSelect, 'gva-station');

		expect(locationSelect.value).toBe('gva-station');
		expect(locationSelect.textContent).toContain('Geneva Station');
	});

	it('pre-fills the departure country from server-side geolocation when no manual selection exists', () => {
		const { getByLabelText } = render(TripDetailsScreen, {
			props: { countryCode: 'es', serverDetectedCountry: 'de' }
		});
		const select = getByLabelText('Departure country') as HTMLSelectElement;
		expect(select.value).toBe('de');
	});

	it('does not let server-side geolocation override a prior manual selection', () => {
		setDepartureCountry('fr', true);
		const { getByLabelText } = render(TripDetailsScreen, {
			props: { countryCode: 'es', serverDetectedCountry: 'de' }
		});
		const select = getByLabelText('Departure country') as HTMLSelectElement;
		expect(select.value).toBe('fr');
	});

	it('upgrades the departure country once a late-resolving device geolocation result arrives', async () => {
		let resolveDevice: (value: string | null) => void = () => {};
		detectDeviceCountryMock.mockReturnValue(
			new Promise((resolve) => {
				resolveDevice = resolve;
			})
		);

		const { getByLabelText } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		const select = getByLabelText('Departure country') as HTMLSelectElement;
		expect(select.value).toBe('es');

		resolveDevice('it');
		await waitFor(() => expect(select.value).toBe('it'));
	});

	it('never overrides a manual selection made before a late-resolving device result arrives', async () => {
		let resolveDevice: (value: string | null) => void = () => {};
		detectDeviceCountryMock.mockReturnValue(
			new Promise((resolve) => {
				resolveDevice = resolve;
			})
		);

		const user = userEvent.setup();
		const { getByLabelText } = render(TripDetailsScreen, { props: { countryCode: 'es' } });
		await user.selectOptions(getByLabelText('Departure country') as HTMLSelectElement, 'fr');

		resolveDevice('it');
		await Promise.resolve();
		await Promise.resolve();
		await Promise.resolve();

		const select = getByLabelText('Departure country') as HTMLSelectElement;
		expect(select.value).toBe('fr');
	});
});
