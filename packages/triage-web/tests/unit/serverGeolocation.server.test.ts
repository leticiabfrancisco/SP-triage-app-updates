import { describe, it, expect, vi, beforeEach } from 'vitest';

const geolocationMock = vi.fn();

vi.mock('@vercel/functions', () => ({
	geolocation: (request: Request) => geolocationMock(request)
}));

import { detectServerCountry } from '$lib/geolocation/serverGeolocation.server';

describe('detectServerCountry', () => {
	beforeEach(() => {
		geolocationMock.mockReset();
	});

	it('returns the lowercased country when it is a valid EU-27 code', () => {
		geolocationMock.mockReturnValue({ country: 'ES' });
		expect(detectServerCountry({} as Request)).toBe('es');
	});

	it('returns null when the country is missing', () => {
		geolocationMock.mockReturnValue({});
		expect(detectServerCountry({} as Request)).toBeNull();
	});

	it('returns null when the country is not in the EU-27 list', () => {
		geolocationMock.mockReturnValue({ country: 'US' });
		expect(detectServerCountry({} as Request)).toBeNull();
	});

	it('returns null and never throws when geolocation() throws', () => {
		geolocationMock.mockImplementation(() => {
			throw new Error('boom');
		});
		expect(() => detectServerCountry({} as Request)).not.toThrow();
		expect(detectServerCountry({} as Request)).toBeNull();
	});
});
