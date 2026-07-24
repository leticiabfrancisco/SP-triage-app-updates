import { common } from './common';
import { welcome } from './welcome';
import { countryOfPurchase } from './countryOfPurchase';
import { tripDetails } from './tripDetails';
import { instructions } from './instructions';

export type TranslationKey =
	| keyof typeof common
	| keyof typeof welcome
	| keyof typeof countryOfPurchase
	| keyof typeof tripDetails
	| keyof typeof instructions;

export type TranslationBundle = Record<TranslationKey, string>;

export const en: TranslationBundle = {
	...common,
	...welcome,
	...countryOfPurchase,
	...tripDetails,
	...instructions
};
