/**
 * Maps one airport's `steps[1]` (the customs-approval/DIVA-equivalent step)
 * across all available locales into a `departureLocations` location item
 * plus 1-2 `customsApprovalSteps` sub-steps, per
 * contracts/content-generation-script.md's Mapping rules.
 *
 * `airportByLocale` shape: { en: <raw airport>, de?: <raw airport>, ... } —
 * `en` is always present (authoritative structure/order); other locales are
 * only present when that locale's concierge.json has a matching entry.
 */

function fieldAcrossLocales(airportByLocale, key) {
	const record = {};
	for (const [lang, airport] of Object.entries(airportByLocale)) {
		const value = airport?.steps?.[1]?.[key];
		if (value) record[lang] = value;
	}
	return record;
}

function buildSubStep(airportByLocale, isAlt) {
	const textKey = isAlt ? 'alt_text' : 'text';
	const descKey = isAlt ? 'alt_description' : 'description';
	const animKey = isAlt ? 'alt_animation' : 'animation';
	const imageKey = isAlt ? 'alt_image' : 'image';
	const refImageKey = isAlt ? 'alt_additional_image' : 'additional_image';
	const refLabelKey = isAlt ? 'alt_additional_image_label' : 'additional_image_label';

	const en = airportByLocale.en.steps[1];
	const referenceImageLabel = fieldAcrossLocales(airportByLocale, refLabelKey);

	return {
		heading: fieldAcrossLocales(airportByLocale, textKey),
		description: fieldAcrossLocales(airportByLocale, descKey),
		animationPath: en[animKey] || undefined,
		image: en[imageKey] || undefined,
		referenceImage: en[refImageKey] || undefined,
		referenceImageLabel: Object.keys(referenceImageLabel).length ? referenceImageLabel : undefined
	};
}

export function mapAirport(airportByLocale) {
	const en = airportByLocale.en;

	return {
		location: { code: en.id, name: en.name, locationType: 'airport' },
		customsApprovalSteps: en.has_two_baggage_flows
			? [buildSubStep(airportByLocale, false), buildSubStep(airportByLocale, true)]
			: [buildSubStep(airportByLocale, false)]
	};
}
