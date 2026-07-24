import { geolocation } from '@vercel/functions';
import { isValidEU27 } from '$lib/countries/eu27';

/**
 * Reads the client's country from Vercel's edge-network-provided geolocation
 * (FR-049 step 2). Never throws — any error or missing/non-EU-27 result
 * resolves to `null`, letting the cascade fall through to the next step.
 */
export function detectServerCountry(request: Request): string | null {
	try {
		const geo = geolocation(request);
		const country = geo.country?.toLowerCase();
		return isValidEU27(country) ? (country as string) : null;
	} catch {
		return null;
	}
}
