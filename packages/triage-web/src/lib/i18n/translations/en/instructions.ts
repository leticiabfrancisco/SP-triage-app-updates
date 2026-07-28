export type InstructionsKey =
	| 'instructions.lottie.fallbackAlt'
	| 'instructions.back'
	| 'instructions.pageTitle'
	| 'instructions.title'
	| 'instructions.shopperPortal.linkLabel'
	| 'instructions.shopperPortal.digitalCustomsLabel'
	| 'instructions.outcomeNote'
	| 'instructions.startAgain.message'
	| 'instructions.startAgain.action'
	| 'instructions.referenceImage.defaultLabel'
	| 'instructions.imageOverlay.close';

export const instructions: Record<InstructionsKey, string> = {
	'instructions.lottie.fallbackAlt': 'Illustration showing the next step',
	'instructions.back': 'Back',
	'instructions.pageTitle': 'Instructions',
	'instructions.title': 'What to do next',
	'instructions.shopperPortal.linkLabel': 'Upload stamped form',
	'instructions.shopperPortal.digitalCustomsLabel': 'Add refund details',
	'instructions.outcomeNote': 'No paper submission is required.',
	'instructions.startAgain.message': 'Have more Tax Free forms? Include them before continuing.',
	'instructions.startAgain.action': 'Start again',
	'instructions.referenceImage.defaultLabel': 'See Customs location',
	'instructions.imageOverlay.close': 'Close'
};
