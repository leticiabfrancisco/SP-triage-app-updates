export type CommonKey =
	| 'header.logo_alt'
	| 'language.select'
	| 'language.sheet_title'
	| 'error.invalid_link.title'
	| 'error.invalid_link.message'
	| 'error.invalid_link.guidance';

export const common: Record<CommonKey, string> = {
	'header.logo_alt': 'Shopper Portal from Planet',
	'language.select': 'Select language',
	'language.sheet_title': 'Select language',
	'error.invalid_link.title': 'This link is invalid',
	'error.invalid_link.message': "The link you followed doesn't match a supported country.",
	'error.invalid_link.guidance': 'Please contact the retailer for a valid link.'
};
