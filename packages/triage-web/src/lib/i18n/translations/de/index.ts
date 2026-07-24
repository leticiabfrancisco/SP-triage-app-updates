import type { TranslationBundle } from '../en';
import { common } from './common';
import { welcome } from './welcome';
import { countryOfPurchase } from './countryOfPurchase';
import { tripDetails } from './tripDetails';
import { instructions } from './instructions';

export const de: TranslationBundle = {
	...common,
	...welcome,
	...countryOfPurchase,
	...tripDetails,
	...instructions
};
