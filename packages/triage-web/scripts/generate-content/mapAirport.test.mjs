import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mapAirport } from './mapAirport.mjs';

const singleFlowAirport = {
	en: {
		id: 'vienna',
		name: 'Vienna',
		has_two_baggage_flows: false,
		steps: [
			{ text: 'Fill form', description: 'Fill form desc' },
			{
				text: 'Get customs approval',
				description: 'Show your form',
				image: '/images/austria/step2a-at.svg',
				additional_image: '/airport-images/austria/vienna-a.png',
				additional_image_label: 'Click here to see the location'
			},
			{ text: 'Send form', description: 'Send form desc' }
		]
	}
};

const twoFlowAirport = {
	en: {
		id: 'vienna',
		name: 'Vienna',
		has_two_baggage_flows: true,
		steps: [
			{ text: 'Fill form', description: 'Fill form desc' },
			{
				text: 'Before security',
				description: 'Before security desc',
				image: '/images/austria/step2a-at.svg',
				alt_text: 'After security',
				alt_description: 'After security desc',
				alt_image: '/images/austria/step2b-at.svg'
			},
			{ text: 'Send form', description: 'Send form desc' }
		]
	},
	de: {
		id: 'wien',
		name: 'Wien',
		has_two_baggage_flows: true,
		steps: [
			{ text: 'Formular ausfüllen', description: 'Beschreibung' },
			{
				text: 'Vor der Sicherheitskontrolle',
				description: 'Vor der Sicherheitskontrolle Beschreibung',
				alt_text: 'Nach der Sicherheitskontrolle',
				alt_description: 'Nach der Sicherheitskontrolle Beschreibung'
			},
			{ text: 'Formular senden', description: 'Beschreibung' }
		]
	}
};

test('single-baggage-flow airport produces exactly one customs-approval sub-step from steps[1]', () => {
	const result = mapAirport(singleFlowAirport);

	assert.equal(result.location.code, 'vienna');
	assert.equal(result.location.name, 'Vienna');
	assert.equal(result.location.locationType, 'airport');
	assert.equal(result.customsApprovalSteps.length, 1);
	assert.equal(result.customsApprovalSteps[0].heading.en, 'Get customs approval');
	assert.equal(result.customsApprovalSteps[0].description.en, 'Show your form');
	assert.equal(result.customsApprovalSteps[0].image, '/images/austria/step2a-at.svg');
	assert.equal(result.customsApprovalSteps[0].referenceImage, '/airport-images/austria/vienna-a.png');
});

test('has_two_baggage_flows: true produces a second sub-step from the alt_* fields', () => {
	const result = mapAirport(twoFlowAirport);

	assert.equal(result.customsApprovalSteps.length, 2);
	assert.equal(result.customsApprovalSteps[0].heading.en, 'Before security');
	assert.equal(result.customsApprovalSteps[0].heading.de, 'Vor der Sicherheitskontrolle');
	assert.equal(result.customsApprovalSteps[0].image, '/images/austria/step2a-at.svg');
	assert.equal(result.customsApprovalSteps[1].heading.en, 'After security');
	assert.equal(result.customsApprovalSteps[1].heading.de, 'Nach der Sicherheitskontrolle');
	assert.equal(result.customsApprovalSteps[1].image, '/images/austria/step2b-at.svg');
});

test('never reads steps[0] (fill-form) or steps[2] (send-form) content', () => {
	const result = mapAirport(singleFlowAirport);
	const allHeadings = result.customsApprovalSteps.flatMap((step) => Object.values(step.heading));

	assert.ok(!allHeadings.includes('Fill form'));
	assert.ok(!allHeadings.includes('Send form'));
});

test('omits a language key entirely when that locale has no airport entry', () => {
	const result = mapAirport(twoFlowAirport);

	assert.ok(!('fr' in result.customsApprovalSteps[0].heading));
});
