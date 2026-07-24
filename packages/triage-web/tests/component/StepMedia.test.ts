import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import userEvent from '@testing-library/user-event';

vi.mock('lottie-web', () => ({
	default: {
		loadAnimation: () => ({ addEventListener: vi.fn(), destroy: vi.fn() })
	}
}));

vi.mock('@lottiefiles/dotlottie-web', () => ({
	DotLottie: vi.fn().mockImplementation(() => ({ addEventListener: vi.fn(), destroy: vi.fn() }))
}));

import StepMedia from '$lib/components/StepMedia.svelte';

describe('StepMedia component', () => {
	beforeEach(() => {
		cleanup();
	});

	it('renders the step image inside a bounded overlay frame when only imageSrc is set', () => {
		const { container } = render(StepMedia, { props: { imageSrc: '/images/customs-step.png' } });
		const frame = container.querySelector('.image-overlay-frame');
		expect(frame).toBeInTheDocument();
	});

	it('renders PlaceholderBox when the step image fails to load', async () => {
		const { container } = render(StepMedia, { props: { imageSrc: '/images/customs-step.png' } });
		const stepImage = container.querySelector('img.step-image') as HTMLImageElement;

		stepImage.dispatchEvent(new Event('error'));
		await Promise.resolve();

		expect(container.querySelector('.placeholder-box')).toBeInTheDocument();
	});

	it('dispatches to LottieBlock for a .json animationPath', () => {
		const { container } = render(StepMedia, {
			props: { animationPath: '/lottie/customs.json', imageSrc: '/images/customs-step.png' }
		});
		expect(container.querySelector('.lottie-block')).toBeInTheDocument();
		expect(container.querySelector('.dotlottie-block')).not.toBeInTheDocument();
	});

	it('dispatches to DotLottieBlock for a .lottie animationPath', () => {
		const { container } = render(StepMedia, {
			props: { animationPath: '/lottie/customs.lottie', imageSrc: '/images/customs-step.png' }
		});
		expect(container.querySelector('.dotlottie-block')).toBeInTheDocument();
	});

	it('renders neither image nor animation when neither prop is set', () => {
		const { container } = render(StepMedia, { props: {} });
		expect(container.querySelector('.image-overlay-frame')).not.toBeInTheDocument();
		expect(container.querySelector('.lottie-block')).not.toBeInTheDocument();
		expect(container.querySelector('.dotlottie-block')).not.toBeInTheDocument();
	});

	it('opens a full-screen ImageOverlay for the reference image when activated', async () => {
		const user = userEvent.setup();
		const { getByRole, container } = render(StepMedia, {
			props: {
				imageSrc: '/images/customs-step.png',
				referenceImageSrc: '/images/customs-reference.png',
				referenceImageLabel: { en: 'See Customs location' }
			}
		});

		await user.click(getByRole('button', { name: 'See Customs location' }));

		expect(container.querySelector('.image-overlay')).toBeInTheDocument();
	});

	it('renders no reference-image trigger when referenceImageSrc is absent', () => {
		const { queryByRole } = render(StepMedia, { props: { imageSrc: '/images/customs-step.png' } });
		expect(queryByRole('button')).not.toBeInTheDocument();
	});
});
