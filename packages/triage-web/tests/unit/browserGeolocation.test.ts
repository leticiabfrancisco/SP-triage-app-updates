import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { detectDeviceCountry } from '$lib/geolocation/browserGeolocation';

const originalGeolocation = navigator.geolocation;

function mockGeolocation(behavior: 'success' | 'denied' | 'unavailable', coords = { latitude: 40.4, longitude: -3.7 }) {
	if (behavior === 'unavailable') {
		// @ts-expect-error deleting a readonly navigator property for the test
		delete navigator.geolocation;
		return;
	}

	Object.defineProperty(navigator, 'geolocation', {
		configurable: true,
		value: {
			getCurrentPosition: (
				success: PositionCallback,
				error: PositionErrorCallback
			) => {
				if (behavior === 'success') {
					success({ coords } as GeolocationPosition);
				} else {
					error({ code: 1, message: 'denied' } as GeolocationPositionError);
				}
			}
		}
	});
}

describe('detectDeviceCountry', () => {
	afterEach(() => {
		Object.defineProperty(navigator, 'geolocation', {
			configurable: true,
			value: originalGeolocation
		});
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	beforeEach(() => {
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({
				ok: true,
				json: async () => ({ countryCode: 'ES' })
			}))
		);
	});

	it('resolves the EU-27 country from a successful position + reverse-geocode', async () => {
		mockGeolocation('success');
		await expect(detectDeviceCountry()).resolves.toBe('es');
	});

	it('resolves null when permission is denied', async () => {
		mockGeolocation('denied');
		await expect(detectDeviceCountry()).resolves.toBeNull();
	});

	it('resolves null when navigator.geolocation is unavailable', async () => {
		mockGeolocation('unavailable');
		await expect(detectDeviceCountry()).resolves.toBeNull();
	});

	it('resolves null when the reverse-geocode call fails', async () => {
		mockGeolocation('success');
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => {
				throw new Error('network down');
			})
		);
		await expect(detectDeviceCountry()).resolves.toBeNull();
	});

	it('resolves null when the reverse-geocoded country is not EU-27', async () => {
		mockGeolocation('success');
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({
				ok: true,
				json: async () => ({ countryCode: 'US' })
			}))
		);
		await expect(detectDeviceCountry()).resolves.toBeNull();
	});
});
