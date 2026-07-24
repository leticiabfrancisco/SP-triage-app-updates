import { config, collection, fields } from '@keystatic/core';
import { EU_27_CODES } from './src/lib/countries/eu27';

const languageFields = () =>
	fields.object({
		en: fields.text({ label: 'English' }),
		fr: fields.text({ label: 'Français' }),
		de: fields.text({ label: 'Deutsch' }),
		es: fields.text({ label: 'Español' }),
		it: fields.text({ label: 'Italiano' }),
		pt: fields.text({ label: 'Português' }),
		ar: fields.text({ label: 'العربية' })
	});

export const countryOptions = Array.from(EU_27_CODES).map((code) => ({
	label: code.toUpperCase(),
	value: code
}));

export default config({
	storage: { kind: 'cloud' },
	cloud: { project: 'planet/shopper-integrator' },
	collections: {
		departureLocations: collection({
			label: 'Departure Locations',
			slugField: 'country',
			path: 'content/departure-locations/*',
			schema: {
				country: fields.slug({ name: { label: 'Country code (lowercase ISO, e.g. es, fr, de)' } }),
				locations: fields.array(
					fields.object({
						code: fields.text({ label: 'Location code (unique across all countries, e.g. madrid-t4)' }),
						name: fields.text({ label: 'Location name' }),
						locationType: fields.select({
							label: 'Location type',
							options: [
								{ label: 'Airport', value: 'airport' },
								{ label: 'Train station', value: 'train_station' },
								{ label: 'Cruise port', value: 'cruise_port' },
								{ label: 'Dropbox', value: 'dropbox' },
								{ label: 'Other', value: 'other' }
							],
							defaultValue: 'airport'
						})
					}),
					{
						label: 'Departure locations in this country',
						itemLabel: (props) => props.fields.name.value || 'New location'
					}
				)
			}
		}),
		customsApprovalSteps: collection({
			label: 'Customs Approval Steps',
			slugField: 'slug',
			path: 'content/customs-approval-steps/*',
			schema: {
				slug: fields.slug({ name: { label: 'Entry name (internal)' } }),
				locationCode: fields.text({
					label: 'Departure location code (must match a location code in Departure Locations)'
				}),
				steps: fields.array(
					fields.object({
						heading: languageFields(),
						description: languageFields(),
						animationPath: fields.text({ label: 'Lottie asset path (optional)' }),
						image: fields.image({
							label: 'Illustration (optional)',
							directory: 'static/images/customs-approval',
							publicPath: '/images/customs-approval/'
						}),
						referenceImage: fields.image({
							label: '"See Customs location" reference image (optional)',
							directory: 'static/images/customs-approval',
							publicPath: '/images/customs-approval/'
						}),
						referenceImageLabel: languageFields()
					}),
					{
						label: 'Sub-steps (1–2; two for before/after-security variants)',
						validation: { length: { min: 1, max: 2 } }
					}
				)
			}
		}),
		routingOutcomeContent: collection({
			label: 'Routing Outcome Content',
			slugField: 'slug',
			path: 'content/routing-outcome-content/*',
			schema: {
				slug: fields.slug({ name: { label: 'Entry name (internal)' } }),
				outcome: fields.select({
					label: 'Routing outcome',
					options: [
						{ label: 'Digital customs (keep the form)', value: 'digital-customs' },
						{ label: 'Send form to Planet', value: 'send-to-planet' }
					],
					defaultValue: 'send-to-planet'
				}),
				heading: languageFields(),
				body: languageFields(),
				animationPath: fields.text({ label: 'Lottie asset path (optional)' }),
				image: fields.image({
					label: 'Illustration (optional)',
					directory: 'static/images/routing-outcome',
					publicPath: '/images/routing-outcome/'
				}),
				shopperPortalUrl: fields.url({
					label: 'Shopper Portal URL (digital-customs / "keep the form" entry only)'
				})
			}
		})
	}
});
