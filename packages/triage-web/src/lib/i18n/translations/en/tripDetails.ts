export type TripDetailsKey =
	| 'tripDetails.heading'
	| 'tripDetails.departureCountry.label'
	| 'tripDetails.departureLocation.label'
	| 'tripDetails.departureLocation.empty'
	| 'tripDetails.departureDate.label'
	| 'tripDetails.continue'
	| 'tripDetails.back';

export const tripDetails: Record<TripDetailsKey, string> = {
	'tripDetails.heading': 'Choose your trip details',
	'tripDetails.departureCountry.label': 'Country of departure',
	'tripDetails.departureLocation.label': 'EU departure location',
	'tripDetails.departureLocation.empty': 'No locations available',
	'tripDetails.departureDate.label': 'Departure date',
	'tripDetails.continue': 'Continue',
	'tripDetails.back': 'Back'
};
