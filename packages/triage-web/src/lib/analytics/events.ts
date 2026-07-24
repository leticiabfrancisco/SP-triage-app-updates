export type FlowEventName =
	| 'welcome_viewed'
	| 'language_selected'
	| 'country_of_purchase_selected'
	| 'trip_details_submitted'
	| 'instructions_viewed'
	| 'routing_outcome_reached';

/**
 * Payload builders for each of FR-053's 6 funnel events, per
 * contracts/analytics-events.md's property table. None of these MAY include
 * name, address, or payment details (FR-056) — adding a property to an
 * existing event or a new event requires updating that contract first.
 */
export function welcomeViewedProps(countryCode: string): Record<string, string> {
	return { countryCode };
}

export function languageSelectedProps(lang: string): Record<string, string> {
	return { lang };
}

export function countryOfPurchaseSelectedProps(countryCode: string): Record<string, string> {
	return { countryCode };
}

export function tripDetailsSubmittedProps(
	departureCountry: string,
	departureCountrySource: string
): Record<string, string> {
	return { departureCountry, departureCountrySource };
}

export function instructionsViewedProps(): Record<string, string> {
	return {};
}

export function routingOutcomeReachedProps(
	outcome: 'digital-customs' | 'send-to-planet'
): Record<string, string> {
	return { outcome };
}
