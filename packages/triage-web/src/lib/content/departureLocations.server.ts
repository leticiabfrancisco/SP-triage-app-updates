import { getContentReader } from './keystaticReader';
import { createContentCache } from './contentCache';
import { DEPARTURE_LOCATIONS, type DepartureLocation, type LocationType } from '$lib/trip/locations';

const CACHE_TTL_MS = 4 * 60 * 1000; // under the 5-minute FR-047 bound
const cache = createContentCache<DepartureLocation[]>(CACHE_TTL_MS);

interface DepartureLocationItem {
	code: string;
	name: string;
	locationType: LocationType;
}

interface DepartureLocationsEntry {
	country: string;
	locations: DepartureLocationItem[];
}

function mapEntry(entry: DepartureLocationsEntry): DepartureLocation[] {
	return entry.locations.map((location) => ({
		code: location.code,
		countryCode: entry.country,
		locationType: location.locationType,
		name: location.name
	}));
}

async function fetchFromReader(): Promise<DepartureLocation[]> {
	const reader = getContentReader();
	const entries = await reader.collections.departureLocations.all();
	return entries.flatMap(({ entry }: { entry: DepartureLocationsEntry }) => mapEntry(entry));
}

/**
 * Returns the current published departure locations, cached with a TTL under
 * 5 minutes. Falls back to the last successfully cached value, then to the
 * static Phase 2 dataset, on any reader error (FR-048) — never throws.
 */
export async function getDepartureLocations(): Promise<DepartureLocation[]> {
	try {
		return await cache.getOrFetch(fetchFromReader);
	} catch {
		return DEPARTURE_LOCATIONS;
	}
}
