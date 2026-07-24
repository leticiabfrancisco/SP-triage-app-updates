/**
 * Writes generated `departureLocations`/`customsApprovalSteps` content as
 * plain YAML, matching the shapes in contracts/keystatic-schema.md. Uses a
 * small hand-rolled YAML serializer (no new dependency) since this script's
 * output shapes are simple/known in advance.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

function needsQuoting(value) {
	return (
		value === '' ||
		/[:#"'{}[\]|>*&!%@`\n]/.test(value) ||
		/^\s|\s$/.test(value) ||
		/^(true|false|null|~)$/i.test(value)
	);
}

function scalar(value) {
	if (typeof value !== 'string') return String(value);
	if (!needsQuoting(value)) return value;
	return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
}

function indentLines(text, spaces) {
	const pad = ' '.repeat(spaces);
	return text
		.split('\n')
		.map((line) => (line ? pad + line : line))
		.join('\n');
}

function dumpRecord(record, indent) {
	return Object.entries(record)
		.map(([key, value]) => `${' '.repeat(indent)}${key}: ${scalar(value)}`)
		.join('\n');
}

function dumpDepartureLocations(entry) {
	const lines = [`country: ${scalar(entry.country)}`, 'locations:'];
	for (const location of entry.locations) {
		lines.push(`  - code: ${scalar(location.code)}`);
		lines.push(`    name: ${scalar(location.name)}`);
		lines.push(`    locationType: ${scalar(location.locationType)}`);
	}
	return lines.join('\n') + '\n';
}

function dumpCustomsApprovalSteps(entry) {
	const lines = [`slug: ${scalar(entry.slug)}`, `locationCode: ${scalar(entry.locationCode)}`, 'steps:'];
	for (const step of entry.steps) {
		lines.push('  - heading:');
		lines.push(indentLines(dumpRecord(step.heading, 6), 0));
		lines.push('    description:');
		lines.push(indentLines(dumpRecord(step.description, 6), 0));
		if (step.animationPath) lines.push(`    animationPath: ${scalar(step.animationPath)}`);
		if (step.image) lines.push(`    image: ${scalar(step.image)}`);
		if (step.referenceImage) lines.push(`    referenceImage: ${scalar(step.referenceImage)}`);
		if (step.referenceImageLabel) {
			lines.push('    referenceImageLabel:');
			lines.push(indentLines(dumpRecord(step.referenceImageLabel, 6), 0));
		}
	}
	return lines.join('\n') + '\n';
}

export function writeDepartureLocations(contentDir, isoCode, entry) {
	const path = `${contentDir}/departure-locations/${isoCode}.yaml`;
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, dumpDepartureLocations(entry));
}

export function writeCustomsApprovalSteps(contentDir, locationCode, entry) {
	const path = `${contentDir}/customs-approval-steps/${locationCode}-customs.yaml`;
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, dumpCustomsApprovalSteps(entry));
}
