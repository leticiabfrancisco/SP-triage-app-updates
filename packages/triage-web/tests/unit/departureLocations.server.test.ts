import { describe, it, expect, vi, beforeEach } from 'vitest';

const allMock = vi.fn();

vi.mock('$lib/content/keystaticReader', () => ({
	getContentReader: () => ({
		collections: {
			departureLocations: { all: allMock }
		}
	})
}));

describe('departureLocations.server', () => {
	beforeEach(() => {
		vi.resetModules();
		allMock.mockReset();
	});

	it('flattens a grouped-country entry into the same DepartureLocation[] shape consumers expect', async () => {
		allMock.mockResolvedValue([
			{
				slug: 'es',
				entry: {
					country: 'es',
					locations: [
						{ code: 'madrid-t1', name: 'Madrid Terminal 1', locationType: 'airport' },
						{ code: 'madrid-t4', name: 'Madrid Terminal 4', locationType: 'airport' }
					]
				}
			}
		]);
		const { getDepartureLocations } = await import('$lib/content/departureLocations.server');

		const result = await getDepartureLocations();

		expect(result).toEqual([
			{ code: 'madrid-t1', countryCode: 'es', locationType: 'airport', name: 'Madrid Terminal 1' },
			{ code: 'madrid-t4', countryCode: 'es', locationType: 'airport', name: 'Madrid Terminal 4' }
		]);
	});

	it('flattens multiple grouped-country entries together', async () => {
		allMock.mockResolvedValue([
			{
				slug: 'es',
				entry: {
					country: 'es',
					locations: [{ code: 'madrid-t1', name: 'Madrid Terminal 1', locationType: 'airport' }]
				}
			},
			{
				slug: 'at',
				entry: {
					country: 'at',
					locations: [{ code: 'vienna', name: 'Vienna', locationType: 'airport' }]
				}
			}
		]);
		const { getDepartureLocations } = await import('$lib/content/departureLocations.server');

		const result = await getDepartureLocations();

		expect(result).toEqual([
			{ code: 'madrid-t1', countryCode: 'es', locationType: 'airport', name: 'Madrid Terminal 1' },
			{ code: 'vienna', countryCode: 'at', locationType: 'airport', name: 'Vienna' }
		]);
	});

	it('serves the last successfully cached result when the reader throws', async () => {
		allMock
			.mockResolvedValueOnce([
				{
					slug: 'es',
					entry: {
						country: 'es',
						locations: [{ code: 'madrid-t1', name: 'Madrid T1', locationType: 'airport' }]
					}
				}
			])
			.mockRejectedValueOnce(new Error('GitHub API unreachable'));
		const { getDepartureLocations } = await import('$lib/content/departureLocations.server');

		await getDepartureLocations();
		const second = await getDepartureLocations();

		expect(second).toEqual([
			{ code: 'madrid-t1', countryCode: 'es', locationType: 'airport', name: 'Madrid T1' }
		]);
	});

	it('falls back to the static DEPARTURE_LOCATIONS dataset when the reader has never succeeded', async () => {
		allMock.mockRejectedValue(new Error('GitHub API unreachable'));
		const { getDepartureLocations } = await import('$lib/content/departureLocations.server');
		const { DEPARTURE_LOCATIONS } = await import('$lib/trip/locations');

		const result = await getDepartureLocations();

		expect(result).toEqual(DEPARTURE_LOCATIONS);
	});

	it('never lets a reader error propagate', async () => {
		allMock.mockRejectedValue(new Error('boom'));
		const { getDepartureLocations } = await import('$lib/content/departureLocations.server');

		await expect(getDepartureLocations()).resolves.toBeDefined();
	});
});
