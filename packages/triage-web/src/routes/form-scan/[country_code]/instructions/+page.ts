import { browser } from '$app/environment';
import { redirect } from '@sveltejs/kit';
import { readFlowState } from '$lib/stores/flowStore';
import { getRedirectPath } from '$lib/flow/guards';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params, data }) => {
	const countryCode = params.country_code.toLowerCase();

	if (browser) {
		const redirectPath = getRedirectPath(countryCode, readFlowState(), 'instructions');
		if (redirectPath) {
			throw redirect(307, `/form-scan/${countryCode}/${redirectPath}`);
		}
	}

	// Must spread `data` (the +page.server.ts load result) — SvelteKit does NOT
	// automatically merge sibling server-load data into a universal load's
	// return value, only what's explicitly returned here reaches the page.
	return { ...data, countryCode };
};
