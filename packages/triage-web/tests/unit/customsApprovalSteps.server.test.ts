import { describe, it, expect, vi, beforeEach } from 'vitest';

const allMock = vi.fn();

vi.mock('$lib/content/keystaticReader', () => ({
	getContentReader: () => ({
		collections: {
			customsApprovalSteps: { all: allMock }
		}
	})
}));

describe('customsApprovalSteps.server', () => {
	beforeEach(() => {
		vi.resetModules();
		allMock.mockReset();
	});

	it('looks up the entry matching the given locationCode and maps its steps', async () => {
		allMock.mockResolvedValue([
			{
				slug: 'madrid-t1-steps',
				entry: {
					locationCode: 'madrid-t1',
					steps: [
						{
							heading: { en: 'Get Customs approval at DIVA kiosk' },
							description: { en: 'Departures area, 3rd floor' },
							animationPath: '/lottie/customs.json',
							image: null,
							referenceImage: null,
							referenceImageLabel: null
						}
					]
				}
			}
		]);
		const { getCustomsApprovalSteps } = await import('$lib/content/customsApprovalSteps.server');

		const result = await getCustomsApprovalSteps('madrid-t1');

		expect(result).toEqual([
			{
				heading: { en: 'Get Customs approval at DIVA kiosk' },
				description: { en: 'Departures area, 3rd floor' },
				animationPath: '/lottie/customs.json',
				imageSrc: undefined,
				referenceImageSrc: undefined,
				referenceImageLabel: undefined
			}
		]);
	});

	it('sanitizes heading/description via sanitizeHtml() before returning them', async () => {
		allMock.mockResolvedValue([
			{
				slug: 'madrid-t1-steps',
				entry: {
					locationCode: 'madrid-t1',
					steps: [
						{
							heading: { en: '<strong>Get Customs approval</strong>' },
							description: { en: '<script>alert(1)</script><strong>Departures area</strong>' }
						}
					]
				}
			}
		]);
		const { getCustomsApprovalSteps } = await import('$lib/content/customsApprovalSteps.server');

		const result = await getCustomsApprovalSteps('madrid-t1');

		expect(result[0].heading.en).toBe('<strong>Get Customs approval</strong>');
		expect(result[0].description.en).toBe('<strong>Departures area</strong>');
	});

	it('returns the last successfully cached steps when the reader throws', async () => {
		allMock
			.mockResolvedValueOnce([
				{
					slug: 'madrid-t1-steps',
					entry: {
						locationCode: 'madrid-t1',
						steps: [{ heading: { en: 'Step 1' }, description: { en: 'Desc 1' } }]
					}
				}
			])
			.mockRejectedValueOnce(new Error('outage'));
		const { getCustomsApprovalSteps } = await import('$lib/content/customsApprovalSteps.server');

		await getCustomsApprovalSteps('madrid-t1');
		const second = await getCustomsApprovalSteps('madrid-t1');

		expect(second[0].heading.en).toBe('Step 1');
	});

	it('falls back to static content and never throws when the reader has never succeeded', async () => {
		allMock.mockRejectedValue(new Error('outage'));
		const { getCustomsApprovalSteps } = await import('$lib/content/customsApprovalSteps.server');

		const result = await getCustomsApprovalSteps('madrid-t1');

		expect(result.length).toBeGreaterThan(0);
		expect(result[0].heading.en).toBeTruthy();
	});
});
