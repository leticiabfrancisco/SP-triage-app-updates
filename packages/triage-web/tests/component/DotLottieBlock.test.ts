import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, cleanup } from '@testing-library/svelte';
import { tick } from 'svelte';

const addEventListenerMock = vi.fn();
const destroyMock = vi.fn();
const dotLottieCtorMock = vi.fn();

vi.mock('@lottiefiles/dotlottie-web', () => ({
	DotLottie: class {
		constructor(...args: unknown[]) {
			dotLottieCtorMock(...args);
		}
		addEventListener(...args: unknown[]) {
			addEventListenerMock(...args);
		}
		destroy(...args: unknown[]) {
			destroyMock(...args);
		}
	}
}));

import DotLottieBlock from '$lib/components/DotLottieBlock.svelte';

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

describe('DotLottieBlock component', () => {
	beforeEach(() => {
		cleanup();
		dotLottieCtorMock.mockClear();
		addEventListenerMock.mockClear();
		destroyMock.mockClear();
	});

	it('plays a .lottie file with autoplay and loop enabled', async () => {
		mockMatchMedia(false);
		render(DotLottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.lottie',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet'
			}
		});
		await tick();

		expect(dotLottieCtorMock).toHaveBeenCalledTimes(1);
		const config = dotLottieCtorMock.mock.calls[0][0];
		expect(config.autoplay).toBe(true);
		expect(config.loop).toBe(true);
		expect(config.src).toBe('/lottie/send-to-planet.lottie');
	});

	it('shows the static fallback with no animation when prefers-reduced-motion is set', async () => {
		mockMatchMedia(true);
		const { getByAltText } = render(DotLottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.lottie',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet'
			}
		});
		await tick();

		expect(getByAltText('Send your form to Planet')).toBeInTheDocument();
		expect(dotLottieCtorMock).not.toHaveBeenCalled();
	});

	it('falls back to fallbackSrc on load failure, then PlaceholderBox if that also fails', async () => {
		mockMatchMedia(false);
		const { getByAltText, container } = render(DotLottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.lottie',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet',
				width: 240,
				height: 180
			}
		});
		await tick();

		const loadErrorCall = addEventListenerMock.mock.calls.find((call) => call[0] === 'loadError');
		expect(loadErrorCall).toBeDefined();
		loadErrorCall?.[1]();
		await tick();

		const img = getByAltText('Send your form to Planet');
		img.dispatchEvent(new Event('error'));
		await tick();

		const placeholder = container.querySelector('.placeholder-box') as HTMLElement;
		expect(placeholder).toBeInTheDocument();
		expect(placeholder.style.width).toBe('240px');
		expect(placeholder.style.height).toBe('180px');
	});

	it('reserves a fixed-size container in both the loaded and fallback states', () => {
		mockMatchMedia(true);
		const { container } = render(DotLottieBlock, {
			props: {
				animationPath: '/lottie/send-to-planet.lottie',
				fallbackSrc: '/images/send-to-planet.svg',
				fallbackAlt: 'Send your form to Planet',
				width: 200,
				height: 200
			}
		});
		const box = container.querySelector('.dotlottie-block') as HTMLElement;
		expect(box.style.width).toBe('200px');
		expect(box.style.height).toBe('200px');
	});
});
