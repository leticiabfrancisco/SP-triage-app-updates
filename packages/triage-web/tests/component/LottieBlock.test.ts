import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import { tick } from 'svelte';

const loadAnimationMock = vi.fn();
const addEventListenerMock = vi.fn();
const destroyMock = vi.fn();

vi.mock('lottie-web', () => ({
	default: {
		loadAnimation: (...args: unknown[]) => {
			loadAnimationMock(...args);
			return { addEventListener: addEventListenerMock, destroy: destroyMock };
		}
	}
}));

import LottieBlock from '$lib/components/LottieBlock.svelte';

function mockMatchMedia(matches: boolean) {
	Object.defineProperty(window, 'matchMedia', {
		configurable: true,
		writable: true,
		value: vi.fn().mockImplementation((query: string) => ({
			matches,
			media: query,
			addEventListener: vi.fn(),
			removeEventListener: vi.fn()
		}))
	});
}

describe('LottieBlock component', () => {
	beforeEach(() => {
		cleanup();
		loadAnimationMock.mockClear();
		addEventListenerMock.mockClear();
		destroyMock.mockClear();
	});

	it('shows the static fallback with no animation when prefers-reduced-motion is set', async () => {
		mockMatchMedia(true);
		const { getByAltText } = render(LottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.json',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet'
			}
		});
		await tick();

		expect(getByAltText('Send your form to Planet')).toBeInTheDocument();
		expect(loadAnimationMock).not.toHaveBeenCalled();
	});

	it('falls back to the static image when the animation reports data_failed', async () => {
		mockMatchMedia(false);
		const { getByAltText } = render(LottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.json',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet'
			}
		});
		await tick();

		expect(loadAnimationMock).toHaveBeenCalledTimes(1);
		const dataFailedCall = addEventListenerMock.mock.calls.find((call) => call[0] === 'data_failed');
		expect(dataFailedCall).toBeDefined();

		dataFailedCall?.[1]();
		await tick();
		expect(getByAltText('Send your form to Planet')).toBeInTheDocument();
	});

	it('falls back to PlaceholderBox when the fallback image itself fails to load', async () => {
		mockMatchMedia(false);
		const { getByAltText, container } = render(LottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.json',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet',
				width: 240,
				height: 180
			}
		});
		await tick();

		const dataFailedCall = addEventListenerMock.mock.calls.find((call) => call[0] === 'data_failed');
		dataFailedCall?.[1]();
		await tick();

		const img = getByAltText('Send your form to Planet');
		img.dispatchEvent(new Event('error'));
		await tick();

		const placeholder = container.querySelector('.placeholder-box') as HTMLElement;
		expect(placeholder).toBeInTheDocument();
		expect(placeholder.style.width).toBe('240px');
		expect(placeholder.style.height).toBe('180px');
	});

	it('renders PlaceholderBox directly when the animation fails and no fallback image is configured', async () => {
		mockMatchMedia(false);
		const { container } = render(LottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.json',
				fallbackSrc: '',
				fallbackAlt: 'Send your form to Planet',
				width: 240,
				height: 180
			}
		});
		await tick();

		const dataFailedCall = addEventListenerMock.mock.calls.find((call) => call[0] === 'data_failed');
		dataFailedCall?.[1]();
		await tick();

		const placeholder = container.querySelector('.placeholder-box') as HTMLElement;
		expect(placeholder).toBeInTheDocument();
	});

	it('reserves a fixed-size container in both the loaded and fallback states', () => {
		mockMatchMedia(true);
		const { container: fallbackContainer } = render(LottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.json',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet',
				width: 200,
				height: 200
			}
		});
		const fallbackBox = fallbackContainer.querySelector('.lottie-block') as HTMLElement;
		expect(fallbackBox.style.width).toBe('200px');
		expect(fallbackBox.style.height).toBe('200px');

		mockMatchMedia(false);
		const { container: loadedContainer } = render(LottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.json',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet',
				width: 200,
				height: 200
			}
		});
		const loadedBox = loadedContainer.querySelector('.lottie-block') as HTMLElement;
		expect(loadedBox.style.width).toBe('200px');
		expect(loadedBox.style.height).toBe('200px');
	});
});
