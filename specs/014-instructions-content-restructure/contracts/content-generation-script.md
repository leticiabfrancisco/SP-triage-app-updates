# Contract: One-Time Content-Generation Script

Governs `packages/triage-web/scripts/generate-content/` (plain Node.js ESM, no new dependency, not imported by any application code path — a content-authoring tool only, run once and its **output** (YAML + copied static assets) is what actually ships).

## Inputs

- `specs/content/i18n/locales/{en,fr,de,es,it,pt}/concierge.json` — per source-locale copy of `list.<countryKey>.airports[]`. `cn` is read for reference only, never written (not a supported application language). No `ar` locale file exists; the script emits no `ar` key, relying on the existing `localizeContent()` `record[lang] || record.en` runtime fallback.
- `specs/content/images/<country>/*.svg`, `specs/content/airport-images/<country>/*` — static illustration/reference-photo assets.
- `specs/content/animations/<City>/*.lottie`, `specs/content/animations/default/*.lottie` — per-location and generic Lottie assets.

## Country scope

All countries present in `concierge.json` **except** `spain` (Spain's `departureLocations`/`customsApprovalSteps` are migrated by hand as part of the Decision 2/3 schema change, not by this script, since they already exist and must render identically per SC-005): `germany`, `italy`, `portugal`, `ireland`, `france`, `austria`, `netherlands`, `czech-republic`, `finland`, `greece`, `denmark`.

## Mapping rules (per airport)

1. **`departureLocations`**: one entry per country file (`content/departure-locations/<isoCode>.yaml`), one `locations[]` item per airport: `code` = airport `id`, `name` = airport `name`, `locationType` = `'airport'` (fixed — no non-airport locations exist in the source data).
2. **`customsApprovalSteps`**: one file per airport (`content/customs-approval-steps/<id>-customs.yaml`), `locationCode` = airport `id`. `steps[]` is built **only from `airports[].steps[1]`** (the customs-approval/DIVA-equivalent step) — `steps[0]` (add-card/fill-form) and `steps[2]` (send-form) are intentionally skipped, since that content is already covered by the two shared, generic `routingOutcomeContent` entries (matches the existing, hand-authored Spain convention exactly — verified against `madrid-t4-customs.yaml`/`malaga-customs.yaml`).
   - Sub-step 1: `heading`/`description` from `steps[1].text`/`steps[1].description` (per locale), `animationPath` from `steps[1].animation` (omitted if empty string), `image` from `steps[1].image` (omitted if empty string), `referenceImage`/`referenceImageLabel` from `steps[1].additional_image`/`additional_image_label`.
   - Sub-step 2 (only when the airport's `has_two_baggage_flows` is `true`): same field mapping using the `alt_*` variants (`alt_text`, `alt_description`, `alt_animation`, `alt_image`, `alt_additional_image`, `alt_additional_image_label`).
   - `country_specific_flow` overrides (seen for `netherlands`/`czech-republic`'s Schiphol/Prague entries) are **never read** — out of scope, deferred per prior `012` decision.
3. **Asset copying**: any non-empty `image`/`additional_image`/`animation`/`alt_*` path referenced by a mapped step is copied from its `specs/content/...` source location into `packages/triage-web/static/images/customs-approval/<id>-customs/` (images) or `static/lottie/` (animations), and the corresponding YAML field is rewritten to the new `/images/customs-approval/...` or `/lottie/...` public path. Assets that are already generic/shared (`specs/content/animations/default/*`, `complete/*`) are copied once and reused by every location that references them, not duplicated per location.
4. **Missing translations**: if a locale's `concierge.json` has no entry for a given country/airport/field, that language key is simply omitted from the YAML — `localizeContent()`'s existing fallback-to-English behavior (FR-010) handles it at render time; the script does not synthesize placeholder text.

## Output guarantees

- Every generated `departureLocations`/`customsApprovalSteps` YAML file MUST validate against the schema in `contracts/keystatic-schema.md` (script output is hand-reviewed against a sample before being trusted for all 75 locations, per quickstart.md).
- The script MUST be idempotent — re-running it against unchanged source data produces byte-identical output (safe to re-run if source content is corrected before final review).
- The script MUST NOT modify anything under `packages/triage-web/content/departure-locations/es.yaml`, `packages/triage-web/content/customs-approval-steps/*.yaml` (Spain), or `packages/triage-web/content/routing-outcome-content/*.yaml` — those are hand-edited separately (Decisions 2/4).
