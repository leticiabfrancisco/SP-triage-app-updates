import type { PageLoad } from './$types';

export const load: PageLoad = () => {
	return { countryCode: undefined, valid: false };
};
