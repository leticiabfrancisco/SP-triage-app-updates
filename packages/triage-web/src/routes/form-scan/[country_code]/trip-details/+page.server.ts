import type { PageServerLoad } from './$types';
import { getDepartureLocations } from '$lib/content/departureLocations.server';
import { detectServerCountry } from '$lib/geolocation/serverGeolocation.server';

export const load: PageServerLoad = async (event) => {
	const departureLocations = await getDepartureLocations();
	const serverDetectedCountry = detectServerCountry(event.request);

	return { departureLocations, serverDetectedCountry };
};
