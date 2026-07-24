/**
 * Orchestrates the one-time content-generation pipeline: readConcierge ->
 * mapAirport (per country/airport, skipping spain) -> copyAssets ->
 * writeContent. Run via `node scripts/generate-content/index.mjs` from
 * `packages/triage-web/` (see quickstart.md US3). Never touches Spain's or
 * routingOutcomeContent's hand-authored content files.
 */
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readConcierge } from './readConcierge.mjs';
import { mapAirport } from './mapAirport.mjs';
import { copyAssets } from './copyAssets.mjs';
import { writeDepartureLocations, writeCustomsApprovalSteps } from './writeContent.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const packageRoot = join(__dirname, '..', '..');
const specsContentDir = join(packageRoot, '..', '..', 'specs', 'content');
const staticDir = join(packageRoot, 'static');
const contentDir = join(packageRoot, 'content');

function copyStepAsset(locationCode, srcRelPath, kind) {
	if (!srcRelPath) return undefined;
	const filename = srcRelPath.split('/').pop();
	const destRelPath =
		kind === 'animation' ? `lottie/${filename}` : `images/customs-approval/${locationCode}-customs/${filename}`;
	const result = copyAssets.copyOne({ specsContentDir, staticDir, srcRelPath, destRelPath });
	return result?.publicPath;
}

function run() {
	const countriesByIsoCode = readConcierge(specsContentDir);

	// First pass: map every airport, tracking which raw codes are used by more
	// than one country (e.g. "other" appears in both Italy and Portugal).
	const countryResults = [];
	const codeUsageCount = new Map();
	for (const [isoCode, airports] of countriesByIsoCode) {
		const mapped = airports.map((airportByLocale) => mapAirport(airportByLocale));
		countryResults.push({ isoCode, mapped });
		for (const { location } of mapped) {
			codeUsageCount.set(location.code, (codeUsageCount.get(location.code) ?? 0) + 1);
		}
	}

	// Second pass: disambiguate any code shared across countries (matching
	// the existing `other-es` convention), copy assets, and write content.
	for (const { isoCode, mapped } of countryResults) {
		const locations = [];

		for (const { location, customsApprovalSteps } of mapped) {
			const code = codeUsageCount.get(location.code) > 1 ? `${location.code}-${isoCode}` : location.code;
			locations.push({ ...location, code });

			const steps = customsApprovalSteps.map((step) => ({
				...step,
				animationPath: copyStepAsset(code, step.animationPath, 'animation'),
				image: copyStepAsset(code, step.image, 'image'),
				referenceImage: copyStepAsset(code, step.referenceImage, 'image')
			}));

			writeCustomsApprovalSteps(contentDir, code, { slug: `${code}-customs`, locationCode: code, steps });
		}

		writeDepartureLocations(contentDir, isoCode, { country: isoCode, locations });
	}
}

run();
