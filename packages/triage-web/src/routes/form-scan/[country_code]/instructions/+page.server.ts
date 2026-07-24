import type { PageServerLoad } from './$types';
import { getCustomsApprovalSteps } from '$lib/content/customsApprovalSteps.server';
import { getRoutingOutcomeContent } from '$lib/content/routingOutcomeContent.server';
import { computeRoutingDecision } from '$lib/trip/routing';
import { DIGITAL_CUSTOMS_COUNTRIES } from '$lib/trip/digitalCustoms';

/**
 * `location`/`countryOfPurchase`/`departureCountry` arrive as query params
 * appended by TripDetailsScreen's Continue action — this data lives only in
 * client-side flow state (sessionStorage), which server load functions can't
 * read directly, so it's passed through the URL for this one navigation.
 */
export const load: PageServerLoad = async ({ url }) => {
	const locationCode = url.searchParams.get('location') ?? '';
	const countryOfPurchase = url.searchParams.get('countryOfPurchase');
	const departureCountry = url.searchParams.get('departureCountry');

	const outcome =
		countryOfPurchase && departureCountry
			? computeRoutingDecision({
					countryOfPurchase,
					departureCountry,
					digitalCustomsCountries: DIGITAL_CUSTOMS_COUNTRIES
				})
			: 'send-to-planet';

	const [customsApprovalSteps, routingOutcomeContent] = await Promise.all([
		getCustomsApprovalSteps(locationCode),
		getRoutingOutcomeContent(outcome)
	]);

	return {
		customsApprovalSteps,
		routingOutcomeContent,
		outcome,
		countryOfPurchase,
		departureCountry
	};
};
