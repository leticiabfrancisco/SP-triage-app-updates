import { isValidEU27 } from '$lib/countries/eu27';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const raw = params.country_code;
	const countryCode = raw.toLowerCase();
	const valid = isValidEU27(countryCode);

	return { countryCode, valid };
};
