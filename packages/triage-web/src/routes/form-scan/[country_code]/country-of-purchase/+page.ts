import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	return { countryCode: params.country_code.toLowerCase() };
};
