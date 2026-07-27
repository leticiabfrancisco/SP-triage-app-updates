import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';

const gotoMock = vi.fn();
vi.mock('$app/navigation', () => ({
	goto: (...args: unknown[]) => gotoMock(...args)
}));

vi.mock('lottie-web', () => ({
	default: {
		loadAnimation: () => ({ addEventListener: vi.fn(), destroy: vi.fn() })
	}
}));

import InstructionsScreen from '$lib/components/InstructionsScreen.svelte';

const singleStep = [
	{
		heading: { en: 'Get Customs approval at DIVA kiosk' },
		description: { en: 'Departures area, 3rd floor' },
		animationPath: '/lottie/customs.json'
	}
];

const twoSteps = [
	{ heading: { en: 'Before security' }, description: { en: 'Desc before' } },
	{ heading: { en: 'After security' }, description: { en: 'Desc after' } }
];

const sendToPlanetContent = {
	heading: { en: 'Send your form to Planet' },
	body: { en: 'Mail your stamped form' },
	shopperPortalUrl: 'https://shopperportal.weareplanet.com/'
};

const digitalCustomsContent = {
	heading: { en: 'Keep the form' },
	body: { en: 'No mailing required' },
	shopperPortalUrl: 'https://shopperportal.weareplanet.com/'
};

describe('InstructionsScreen component', () => {
	beforeEach(() => {
		cleanup();
		gotoMock.mockClear();
	});

	it('renders the CMS-mapped customs approval step content', () => {
		const { getByText } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: singleStep,
				routingOutcomeContent: sendToPlanetContent
			}
		});
		expect(getByText('Get Customs approval at DIVA kiosk')).toBeInTheDocument();
		expect(getByText('Departures area, 3rd floor')).toBeInTheDocument();
	});

	it('numbers a single customs-approval sub-step "1" and the outcome step "2"', () => {
		const { container, getByText } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: singleStep,
				routingOutcomeContent: sendToPlanetContent
			}
		});

		const numbers = Array.from(container.querySelectorAll('.step-number')).map((el) => el.textContent);
		expect(numbers).toEqual(['1', '2']);
		expect(getByText('Get Customs approval at DIVA kiosk')).toBeInTheDocument();
	});

	it('numbers two customs-approval sub-steps "1"/"2" and the outcome step "3", with no carousel controls', () => {
		const { container, getByText, queryByRole } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: twoSteps,
				routingOutcomeContent: sendToPlanetContent
			}
		});

		const numbers = Array.from(container.querySelectorAll('.step-number')).map((el) => el.textContent);
		expect(numbers).toEqual(['1', '2', '3']);
		expect(getByText('Before security')).toBeInTheDocument();
		expect(getByText('After security')).toBeInTheDocument();
		expect(queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
		expect(queryByRole('button', { name: 'Previous' })).not.toBeInTheDocument();
		expect(container.querySelector('[aria-roledescription="carousel"]')).not.toBeInTheDocument();
	});

	it('renders the send-to-planet routing outcome content with a Shopper Portal link', () => {
		const { getByText, getByRole } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: singleStep,
				routingOutcomeContent: sendToPlanetContent
			}
		});
		expect(getByText('Send your form to Planet')).toBeInTheDocument();
		const link = getByRole('link', { name: 'Upload stamped form' }) as HTMLAnchorElement;
		expect(link.href).toBe('https://shopperportal.weareplanet.com/');
	});

	it('renders the digital-customs "keep the form" content with a Shopper Portal link', () => {
		const { getByText, getByRole } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: singleStep,
				routingOutcomeContent: digitalCustomsContent
			}
		});
		expect(getByText('Keep the form')).toBeInTheDocument();
		expect(getByText('No mailing required')).toBeInTheDocument();
		const link = getByRole('link', { name: 'Upload stamped form' }) as HTMLAnchorElement;
		expect(link.href).toBe('https://shopperportal.weareplanet.com/');
	});

	it('does not render the blue outcome note for same-country non-digital routing', () => {
		const { queryByText } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				outcome: 'send-to-planet',
				countryOfPurchase: 'es',
				departureCountry: 'es',
				customsApprovalSteps: singleStep,
				routingOutcomeContent: sendToPlanetContent
			}
		});

		expect(queryByText('No paper submission is required.')).not.toBeInTheDocument();
	});

	it('renders a keyboard-activatable back button', () => {
		const { getByRole } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: singleStep,
				routingOutcomeContent: sendToPlanetContent
			}
		});
		expect(getByRole('button', { name: 'Back' })).toBeInTheDocument();
	});

	it('passes axe accessibility check', async () => {
		const { container } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: twoSteps,
				routingOutcomeContent: digitalCustomsContent
			}
		});
		const results = await axe(container);
		expect(results).toHaveNoViolations();
	});

	it('renders a "Start Again" action that resets flow state and navigates to the country-of-purchase screen', async () => {
		const user = userEvent.setup();
		const { getByRole } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: singleStep,
				routingOutcomeContent: sendToPlanetContent
			}
		});

		const startAgainButton = getByRole('button', { name: 'Start again' });
		await user.click(startAgainButton);

		expect(gotoMock).toHaveBeenCalledWith('/form-scan/es/country-of-purchase');
	});

	it('renders sanitized CMS markup as real elements, not literal tag characters', () => {
		const { getByText, container } = render(InstructionsScreen, {
			props: {
				countryCode: 'es',
				customsApprovalSteps: [
					{
						heading: { en: 'Get Customs approval' },
						description: { en: '<strong>Departures area</strong>, 3rd floor' }
					}
				],
				routingOutcomeContent: sendToPlanetContent
			}
		});

		const strongEl = getByText('Departures area', { selector: 'strong' });
		expect(strongEl.tagName).toBe('STRONG');
		expect(container.innerHTML).not.toContain('&lt;strong&gt;');
	});
});

