export type CascadeSource = 'session' | 'server-ip' | 'device' | 'country-of-purchase';

export interface CascadeInput {
	sessionDepartureCountry: string | null;
	sessionManuallySet: boolean;
	serverIpCountry: string | null;
	deviceCountry: string | null;
	countryOfPurchase: string;
}

export interface CascadeResult {
	countryCode: string;
	source: CascadeSource;
}

/**
 * Implements FR-049/FR-051/FR-052's 4-step departure-country cascade:
 * a manual session choice always wins; otherwise prefer server-side IP
 * geolocation, then device geolocation, then fall back to country-of-purchase.
 * Pure function — no I/O, no timers, no SvelteKit imports.
 */
export function resolveDepartureCountry(input: CascadeInput): CascadeResult {
	const { sessionDepartureCountry, sessionManuallySet, serverIpCountry, deviceCountry, countryOfPurchase } =
		input;

	if (sessionManuallySet && sessionDepartureCountry) {
		return { countryCode: sessionDepartureCountry, source: 'session' };
	}

	if (serverIpCountry) {
		return { countryCode: serverIpCountry, source: 'server-ip' };
	}

	if (deviceCountry) {
		return { countryCode: deviceCountry, source: 'device' };
	}

	return { countryCode: countryOfPurchase, source: 'country-of-purchase' };
}
