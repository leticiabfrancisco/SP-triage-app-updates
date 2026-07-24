import { isValidEU27 } from '$lib/countries/eu27';

const REVERSE_GEOCODE_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';
const DEFAULT_TIMEOUT_MS = 3000;

function getCurrentPositionWithTimeout(timeoutMs: number): Promise<GeolocationPosition | null> {
	return new Promise((resolve) => {
		if (typeof navigator === 'undefined' || !navigator.geolocation) {
			resolve(null);
			return;
		}

		let settled = false;
		const timer = setTimeout(() => {
			if (settled) return;
			settled = true;
			resolve(null);
		}, timeoutMs);

		navigator.geolocation.getCurrentPosition(
			(position) => {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				resolve(position);
			},
			() => {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				resolve(null);
			},
			{ timeout: timeoutMs }
		);
	});
}

async function reverseGeocodeCountry(latitude: number, longitude: number): Promise<string | null> {
	try {
		const url = `${REVERSE_GEOCODE_URL}?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;
		const response = await fetch(url);
		if (!response.ok) return null;

		const data = await response.json();
		const country = typeof data.countryCode === 'string' ? data.countryCode.toLowerCase() : null;
		return isValidEU27(country ?? undefined) ? country : null;
	} catch {
		return null;
	}
}

/**
 * Best-effort browser geolocation → EU-27 country (FR-049 step 3). Only ever
 * called after the browser's native permission prompt is accepted; resolves
 * to `null` (never rejects) on denial, timeout, missing API, or reverse-geocode
 * failure, so it can never block or fail the Trip Details screen (SC-020).
 */
export async function detectDeviceCountry(timeoutMs = DEFAULT_TIMEOUT_MS): Promise<string | null> {
	try {
		const position = await getCurrentPositionWithTimeout(timeoutMs);
		if (!position) return null;
		return await reverseGeocodeCountry(position.coords.latitude, position.coords.longitude);
	} catch {
		return null;
	}
}
