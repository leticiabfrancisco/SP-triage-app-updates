import { z } from 'zod';

const LOCALES = ['en', 'fr', 'de', 'es', 'it', 'pt', 'ar'] as const;

const stepSchema = z.object({
	heading: z.string().min(1),
	description: z.string().min(1),
	animationPath: z.string().startsWith('/lottie/').nullable().optional(),
	image: z.string().startsWith('/images/').nullable().optional(),
	referenceImage: z.string().startsWith('/images/').nullable().optional(),
	referenceImageLabel: z.string().optional()
});

const entrySchema = z.object({
	slug: z.string().min(1),
	locationCode: z.string().min(1),
	steps: z.array(stepSchema)
});

export type CustomsApprovalStepsEntry = z.infer<typeof entrySchema>;

/** Full file schema: one entry per locale, all 7 locales required (single_file i18n). */
export const customsApprovalStepsFileSchema = z.object(
	Object.fromEntries(LOCALES.map((locale) => [locale, entrySchema])) as Record<
		(typeof LOCALES)[number],
		typeof entrySchema
	>
);

export type CustomsApprovalStepsFile = z.infer<typeof customsApprovalStepsFileSchema>;
