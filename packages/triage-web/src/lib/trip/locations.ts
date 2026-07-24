export type LocationType = 'airport' | 'train_station' | 'cruise_port' | 'dropbox' | 'other';

export interface DepartureLocation {
	code: string;
	countryCode: string;
	locationType: LocationType;
	name: string;
}

/**
 * Hardcoded static fallback departure locations (FR-048) — served when the
 * Keystatic CMS has never been successfully reached (cold-start outage).
 * Replaced by CMS data in the normal case via
 * `$lib/content/departureLocations.server.ts`. `name` is an untranslated
 * proper noun (see spec.md Clarifications, Session 2026-07-17).
 */
export const DEPARTURE_LOCATIONS: DepartureLocation[] = [
	{ code: 'madrid-airport', countryCode: 'es', locationType: 'airport', name: 'Madrid–Barajas Airport' },
	{ code: 'barcelona-airport', countryCode: 'es', locationType: 'airport', name: 'Barcelona–El Prat Airport' },
	{ code: 'cdg-airport', countryCode: 'fr', locationType: 'airport', name: 'Paris Charles de Gaulle Airport' },
	{ code: 'orly-airport', countryCode: 'fr', locationType: 'airport', name: 'Paris Orly Airport' },
	{ code: 'fco-airport', countryCode: 'it', locationType: 'airport', name: 'Rome Fiumicino Airport' },
	{ code: 'fra-airport', countryCode: 'de', locationType: 'airport', name: 'Frankfurt Airport' }
];
