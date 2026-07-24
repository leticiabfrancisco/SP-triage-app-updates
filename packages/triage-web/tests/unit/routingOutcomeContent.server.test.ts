import { describe, it, expect, vi, beforeEach } from 'vitest';

const allMock = vi.fn();

vi.mock('$lib/content/keystaticReader', () => ({
	getContentReader: () => ({
		collections: {
			routingOutcomeContent: { all: allMock }
		}
	})
}));

describe('routingOutcomeContent.server', () => {
	beforeEach(() => {
		vi.resetModules();
		allMock.mockReset();
	});

	it('maps both outcome entries to the RoutingOutcomeContent runtime shape', async () => {
		allMock.mockResolvedValue([
			{
				slug: 'digital-customs',
				entry: {
					outcome: 'digital-customs',
					heading: { en: 'Keep the form' },
					body: { en: 'No mailing required' },
					shopperPortalUrl: 'https://shopperportal.weareplanet.com/',
					animationPath: '/lottie/digital-customs-fill-form.lottie',
					image: null
				}
			},
			{
				slug: 'send-to-planet',
				entry: {
					outcome: 'send-to-planet',
					heading: { en: 'Send your form to Planet' },
					body: { en: 'Mail your stamped form' },
					shopperPortalUrl: null,
					animationPath: null,
					image: null
				}
			}
		]);
		const { getRoutingOutcomeContent } = await import('$lib/content/routingOutcomeContent.server');

		const digitalCustoms = await getRoutingOutcomeContent('digital-customs');
		const sendToPlanet = await getRoutingOutcomeContent('send-to-planet');

		expect(digitalCustoms).toEqual({
			heading: { en: 'Keep the form' },
			body: { en: 'No mailing required' },
			shopperPortalUrl: 'https://shopperportal.weareplanet.com/',
			animationPath: '/lottie/digital-customs-fill-form.lottie',
			imageSrc: undefined
		});
		expect(sendToPlanet).toEqual({
			heading: { en: 'Send your form to Planet' },
			body: { en: 'Mail your stamped form' },
			shopperPortalUrl: undefined,
			animationPath: undefined,
			imageSrc: undefined
		});
	});

	it('maps animationPath/image onto animationPath/imageSrc, undefined when absent', async () => {
		allMock.mockResolvedValue([
			{
				slug: 'send-to-planet',
				entry: {
					outcome: 'send-to-planet',
					heading: { en: 'H' },
					body: { en: 'B' },
					animationPath: '/lottie/send-to-planet-send-form.lottie',
					image: '/images/routing-outcome/send-to-planet.png'
				}
			}
		]);
		const { getRoutingOutcomeContent } = await import('$lib/content/routingOutcomeContent.server');

		const result = await getRoutingOutcomeContent('send-to-planet');

		expect(result.animationPath).toBe('/lottie/send-to-planet-send-form.lottie');
		expect(result.imageSrc).toBe('/images/routing-outcome/send-to-planet.png');
	});

	it('sanitizes heading/body via sanitizeHtml() before returning them', async () => {
		allMock.mockResolvedValue([
			{
				slug: 'send-to-planet',
				entry: {
					outcome: 'send-to-planet',
					heading: { en: '<strong>Send it back</strong>' },
					body: { en: '<script>alert(1)</script><em>Mail your form</em>' }
				}
			}
		]);
		const { getRoutingOutcomeContent } = await import('$lib/content/routingOutcomeContent.server');

		const result = await getRoutingOutcomeContent('send-to-planet');

		expect(result.heading.en).toBe('<strong>Send it back</strong>');
		expect(result.body.en).toBe('<em>Mail your form</em>');
	});

	it('serves the last successfully cached content when the reader throws', async () => {
		allMock
			.mockResolvedValueOnce([
				{
					slug: 'send-to-planet',
					entry: { outcome: 'send-to-planet', heading: { en: 'H' }, body: { en: 'B' } }
				}
			])
			.mockRejectedValueOnce(new Error('outage'));
		const { getRoutingOutcomeContent } = await import('$lib/content/routingOutcomeContent.server');

		await getRoutingOutcomeContent('send-to-planet');
		const second = await getRoutingOutcomeContent('send-to-planet');

		expect(second.heading.en).toBe('H');
	});

	it('falls back to static content and never throws when the reader has never succeeded', async () => {
		allMock.mockRejectedValue(new Error('outage'));
		const { getRoutingOutcomeContent } = await import('$lib/content/routingOutcomeContent.server');

		const digitalCustoms = await getRoutingOutcomeContent('digital-customs');
		const sendToPlanet = await getRoutingOutcomeContent('send-to-planet');

		expect(digitalCustoms.heading.en).toBeTruthy();
		expect(sendToPlanet.heading.en).toBeTruthy();
	});
});
