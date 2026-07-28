import { describe, it, expect, vi, beforeEach } from 'vitest';

const loadCollectionMock = vi.fn();

vi.mock('$lib/content/yamlReader', () => ({
	loadCollection: loadCollectionMock
}));

describe('customsApprovalSteps.server', () => {
	beforeEach(() => {
		vi.resetModules();
		loadCollectionMock.mockReset();
	});

	it('looks up the entry matching the given locationCode and maps its steps', async () => {
		loadCollectionMock.mockResolvedValue([
			{
				en: {
					slug: 'madrid-t1-steps',
					locationCode: 'madrid-t1',
					steps: [
						{
							heading: 'Get Customs approval at DIVA kiosk',
							description: 'Departures area, 3rd floor',
							animationPath: '/lottie/customs.json',
							image: null,
							referenceImage: null,
							referenceImageLabel: null
						}
					]
				},
				fr: {
					slug: 'madrid-t1-steps',
					locationCode: 'madrid-t1',
					steps: [
						{
							heading: 'Obtenez approbation',
							description: 'Zone des départs, 3e étage',
							animationPath: '/lottie/customs.json',
							image: null,
							referenceImage: null,
							referenceImageLabel: null
						}
					]
				},
				de: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				es: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				it: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				pt: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				ar: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] }
			}
		]);
		const { getCustomsApprovalSteps } = await import('$lib/content/customsApprovalSteps.server');

		const result = await getCustomsApprovalSteps('madrid-t1');

		expect(result).toEqual([
			{
				heading: { en: 'Get Customs approval at DIVA kiosk', fr: 'Obtenez approbation', de: 'H', es: 'H', it: 'H', pt: 'H', ar: 'H' },
				description: { en: 'Departures area, 3rd floor', fr: 'Zone des départs, 3e étage', de: 'D', es: 'D', it: 'D', pt: 'D', ar: 'D' },
				animationPath: '/lottie/customs.json',
				imageSrc: undefined,
				referenceImageSrc: undefined,
				referenceImageLabel: undefined
			}
		]);
	});

	it('sanitizes heading/description via sanitizeHtml() before returning them', async () => {
		loadCollectionMock.mockResolvedValue([
			{
				en: {
					slug: 'madrid-t1-steps',
					locationCode: 'madrid-t1',
					steps: [
						{
							heading: '<strong>Get Customs approval</strong>',
							description: '<script>alert(1)</script><strong>Departures area</strong>'
						}
					]
				},
				fr: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				de: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				es: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				it: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				pt: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] },
				ar: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'H', description: 'D' }] }
			}
		]);
		const { getCustomsApprovalSteps } = await import('$lib/content/customsApprovalSteps.server');

		const result = await getCustomsApprovalSteps('madrid-t1');

		expect(result[0].heading.en).toBe('<strong>Get Customs approval</strong>');
		expect(result[0].description.en).toBe('<strong>Departures area</strong>');
	});

	it('returns the last successfully cached steps when the reader throws', async () => {
		loadCollectionMock
			.mockResolvedValueOnce([
				{
					en: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'Step 1', description: 'Desc 1' }] },
					fr: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'S', description: 'D' }] },
					de: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'S', description: 'D' }] },
					es: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'S', description: 'D' }] },
					it: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'S', description: 'D' }] },
					pt: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'S', description: 'D' }] },
					ar: { slug: 'madrid-t1-steps', locationCode: 'madrid-t1', steps: [{ heading: 'S', description: 'D' }] }
				}
			])
			.mockRejectedValueOnce(new Error('outage'));
		const { getCustomsApprovalSteps } = await import('$lib/content/customsApprovalSteps.server');

		await getCustomsApprovalSteps('madrid-t1');
		const second = await getCustomsApprovalSteps('madrid-t1');

		expect(second[0].heading.en).toBe('Step 1');
	});

	it('falls back to static content and never throws when the reader has never succeeded', async () => {
		loadCollectionMock.mockRejectedValue(new Error('outage'));
		const { getCustomsApprovalSteps } = await import('$lib/content/customsApprovalSteps.server');

		const result = await getCustomsApprovalSteps('madrid-t1');

		expect(result.length).toBeGreaterThan(0);
		expect(result[0].heading.en).toBeTruthy();
	});
});
