export type RoutingDecision = 'send-to-planet' | 'digital-customs';

export interface RoutingInput {
	countryOfPurchase: string;
	departureCountry: string;
	digitalCustomsCountries: Set<string>;
}

/**
 * Implements FR-035's truth table:
 * - departureCountry !== countryOfPurchase -> send-to-planet
 * - equal, but countryOfPurchase not in digital-customs list -> send-to-planet
 * - equal, and countryOfPurchase is in digital-customs list -> digital-customs
 */
export function computeRoutingDecision(input: RoutingInput): RoutingDecision {
	const { countryOfPurchase, departureCountry, digitalCustomsCountries } = input;

	if (departureCountry !== countryOfPurchase) {
		return 'send-to-planet';
	}

	if (!digitalCustomsCountries.has(countryOfPurchase)) {
		return 'send-to-planet';
	}

	return 'digital-customs';
}
