export type WelcomeKey =
	| 'welcome.heading'
	| 'welcome.subtitle'
	| 'welcome.step1'
	| 'welcome.step1_desc'
	| 'welcome.step2'
	| 'welcome.step2_desc'
	| 'welcome.step3'
	| 'welcome.step3_desc'
	| 'welcome.cta';

export const welcome: Record<WelcomeKey, string> = {
	'welcome.heading': 'Get ready to complete your Tax Free refund',
	'welcome.subtitle': "Just 3 quick steps. We'll guide you through everything.",
	'welcome.step1': 'Where you shopped',
	'welcome.step1_desc': 'Select the country where you received your Tax Free form.',
	'welcome.step2': 'Departure details',
	'welcome.step2_desc': "We'll explain what you need to do before leaving the EU.",
	'welcome.step3': 'Next steps',
	'welcome.step3_desc': 'Find out what you need for Customs validation.',
	'welcome.cta': 'Get started'
};
