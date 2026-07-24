export type CountryOfPurchaseKey =
	| 'countryOfPurchase.heading'
	| 'countryOfPurchase.subtitle'
	| 'countryOfPurchase.label'
	| 'countryOfPurchase.continue'
	| 'countryOfPurchase.back';

export const countryOfPurchase: Record<CountryOfPurchaseKey, string> = {
	'countryOfPurchase.heading': 'Choose your purchase details',
	'countryOfPurchase.subtitle': 'Confirm the country where you received your Tax Free form.',
	'countryOfPurchase.label': 'Country of purchase',
	'countryOfPurchase.continue': 'Continue',
	'countryOfPurchase.back': 'Back'
};
