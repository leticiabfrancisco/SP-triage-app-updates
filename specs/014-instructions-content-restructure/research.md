# Phase 0 Research: Instructions Content Restructure

## Decision 1: Replace `customsApprovalSteps.locationCode` `relationship` field with plain `text`

**Decision**: Change `keystatic.config.ts`'s `customsApprovalSteps.locationCode` from `fields.relationship({ collection: 'departureLocations' })` to `fields.text({ label: 'Departure location code (must match a location code in Departure Locations)' })`.

**Rationale**: Keystatic's `relationship` field always points at a whole collection **entry** (identified by that collection's `slugField`), never at an item nested inside one entry's array. Once `departureLocations` is grouped by country (User Story 2), the collection's `slugField` becomes the country code — a `relationship` field could then only let an editor pick a country, not a specific airport/station within it, which would break the per-location link FR-006 requires. A plain text field storing the location's own `code` string preserves exactly the same lookup this code already performs today: `customsApprovalSteps.server.ts`'s `getCustomsApprovalSteps(locationCode)` already just does `entries.find((e) => e.locationCode === locationCode)` against a flat string — it never dereferenced Keystatic's relationship object shape. **This means the runtime lookup code requires zero changes** — only the schema field type and its Admin UI editing experience change (free-text entry instead of a picker).

**Alternatives considered**:
- Keep `departureLocations` one-file-per-location (no grouping) so the `relationship` field keeps working — rejected, defeats User Story 2/FR-005/SC-002 entirely.
- Model departure locations as a nested-in-country array but give each array item its own document/slug via Keystatic's not-yet-stable nested-collections feature — rejected as unnecessary complexity (YAGNI); a plain text code is simpler and already matches the existing lookup pattern.

## Decision 2: `departureLocations` grouped-by-country schema shape

**Decision**: `departureLocations` collection keeps `path: 'content/departure-locations/*'` but `slugField: 'country'`, with `country: fields.slug({ name: { label: 'Country code (lowercase ISO, e.g. es, fr, de)' } })` and a new `locations: fields.array(fields.object({ code, name, locationType }), { label: '...', itemLabel: (props) => props.fields.name.value })`. One YAML file per country (e.g. `content/departure-locations/es.yaml`) replaces one file per location.

**Rationale**: Keystatic's docs (`keystatic.com/docs/collections`) state `slugField` is "recommended" to pair with a `fields.slug` field, but doesn't require the slug value to be a human name — using the country's own lowercase ISO code as the slug's "name" input keeps the collection's per-country filename convention consistent with the rest of the codebase (`EU_27_CODES`, `DepartureLocation.countryCode`), and needs zero changes to `keystatic.config.ts`'s existing `countryOptions` derivation. `fields.array` of `fields.object` is the standard Keystatic pattern already used for `customsApprovalSteps.steps` in this same config — no new field-type risk.

**Alternatives considered**:
- Use `fields.select` bound to `EU_27_CODES` as the slugField directly — rejected; Keystatic's documented pattern pairs `slugField` with a `fields.slug` field, and reusing the proven `code: fields.slug(...)` pattern already used elsewhere in this same config file is lower-risk.

## Decision 3: `departureLocations.server.ts` flattening

**Decision**: `fetchFromReader()` becomes a `.flatMap()`: for each country entry, map every item in its `locations[]` array to a `DepartureLocation` (`code`, `countryCode: entry.country`, `locationType`, `name`), exactly reproducing today's flat return shape. `getDepartureLocations()`'s public signature and its Phase 2 static-fallback behavior (FR-048) are unchanged.

**Rationale**: Every downstream consumer (trip-details location picker, `customsApprovalSteps.server.ts`'s lookup) already only ever consumes a flat `DepartureLocation[]` — grouping is purely a **content-authoring** convenience (FR-005), not a runtime data-shape change, so isolating the flatten step inside this one file keeps the blast radius to a single ~10-line change (Single Responsibility).

## Decision 4: `routingOutcomeContent` gains optional `animationPath` + `image`

**Decision**: Add `animationPath: fields.text({ label: 'Lottie asset path (optional)' })` and `image: fields.image({ label: 'Illustration (optional)', directory: 'static/images/routing-outcome', publicPath: '/images/routing-outcome/' })` to the `routingOutcomeContent` schema (FR-004). `routingOutcomeContent.server.ts`'s `RawEntry`/`RoutingOutcomeContent`/`mapEntry` gain `animationPath?: string`/`imageSrc?: string`, mirroring the exact optional-field mapping pattern already used in `customsApprovalSteps.server.ts`.

**Rationale**: Reuses an already-proven mapping pattern verbatim rather than inventing a new one (Simplicity/YAGNI). No `referenceImage` field is added to `routingOutcomeContent` — the spec's Edge Cases and FR-004 only ever describe the animation → image → placeholder cascade for this step, never a tappable reference-image overlay (that concept is specific to a departure location's physical DIVA kiosk, not the shared, location-independent routing outcome).

**Generic assets for the two existing entries**: `specs/content/animations/default/1- Fill form.lottie` → `digital-customs.yaml`'s new `animationPath` (matches its "add your card" copy); `specs/content/animations/default/3- Send form.lottie` → `send-to-planet.yaml`'s new `animationPath` (matches its "mail your form" copy). Both already exist as generic (non-country-specific) assets referenced by multiple Spain locations' outer steps in `concierge.json`, confirming they're intended as shared/generic, not per-location.

## Decision 5: Extract `StepMedia.svelte` from `CustomsApprovalCarousel.svelte`; delete the carousel

**Decision**: Extract the animation → image → reference-image cascade (currently inlined in `CustomsApprovalCarousel.svelte`: `isDotLottie` check, `LottieBlock`/`DotLottieBlock`/`StepImage`/`ReferenceImageViewer`) into a new `StepMedia.svelte` taking `animationPath?`, `imageSrc?`, `referenceImageSrc?`, `referenceImageLabel?` props. `InstructionsScreen.svelte` deletes its `CustomsApprovalCarousel` usage and instead loops `customsApprovalSteps` rendering one `NumberedStep` per sub-step (heading/description/`StepMedia`), then renders one final `NumberedStep` for `routingOutcomeContent` (heading/body/`StepMedia`/shopper-portal link) numbered `steps.length + 1`. `CustomsApprovalCarousel.svelte`, its test, and its now-dead `instructions.carousel.previous`/`next`/`stepIndicator` translation keys are deleted (constitution: dead code MUST be removed).

**Rationale**: FR-001/FR-002/FR-003 require no carousel and correct automatic numbering; extracting the shared cascade avoids duplicating it between the per-substep rendering and the new outcome-step media slot (SOLID Single Responsibility), and is a pure refactor — the cascade's actual fallback behavior (animation → image → placeholder) is unchanged, so `LottieBlock`/`DotLottieBlock`/`StepImage`/`PlaceholderBox` need no changes.

## Decision 6: Content-generation approach for User Story 3 (75 new locations)

**Decision**: Write a one-time, plain Node.js ESM script under `packages/triage-web/scripts/generate-content/` (no new dependency — uses only `node:fs`/`node:path`) that:
1. Reads `specs/content/i18n/locales/{en,fr,de,es,it,pt}/concierge.json` (source has no dedicated `ar` locale; per the spec's Assumptions, Arabic falls back to English — the script simply omits an `ar` key so `localizeContent()`'s existing `record[lang] || record.en` fallback applies unchanged).
2. For every country except Spain (already migrated by hand as part of Decision 2/3's schema change), builds one grouped `content/departure-locations/<countryCode>.yaml` from each `airports[]` entry's `id`/`name` (`locationType` defaults to `'airport'` — the source data has no non-airport locations).
3. For every airport, maps **only the middle `steps[1]`** entry (and its `alt_*` sibling fields when `has_two_baggage_flows` is `true`, as a second sub-step) into one `content/customs-approval-steps/<locationCode>-customs.yaml` — reproducing the exact convention already used to hand-author all 12 existing Spain files (verified: Spain's `madrid-t4-customs.yaml`/`malaga-customs.yaml` etc. only ever encode `steps[1]`, never `steps[0]` "fill form" or `steps[2]` "send form", since those are already covered by the two shared, generic `routingOutcomeContent` entries).
4. Copies the referenced `.svg`/`.png`/`.jpg`/`.lottie` assets from `specs/content/images/`, `specs/content/airport-images/`, and `specs/content/animations/` into `packages/triage-web/static/images/customs-approval/<locationCode>-customs/` and `static/lottie/`, matching the existing Spain naming convention (per repo memory: `<locationCode>-diva.lottie` where a dedicated animation exists).
5. Is split into small single-purpose modules (`readConcierge.mjs`, `mapAirport.mjs`, `writeContent.mjs`, `copyAssets.mjs`, `index.mjs`) to respect the constitution's 150-line file cap even though the script is a one-time authoring tool, not shipped/imported application code.

**Rationale**: Authoring ~75 locations × up to 2 sub-steps × 6 translated languages × several fields by hand is not practical or reliable; a script deterministically reproduces the exact mapping convention already proven correct for Spain, and is fully reviewable (its output is plain YAML + static assets committed to the repo, same as if a human had typed them). The script itself is not imported by any application code path, so it carries no runtime risk.

**Netherlands/Prague `country_specific_flow` override**: Per `012-web-triage-integrations`'s prior decision (repo memory), this override (Schiphol's digital NL Customs VAT app steps, Prague's variant) is **out of scope** and remains deferred — the script only ever reads each airport's base `steps[]`, never `country_specific_flow`. Worth reconfirming with product before a future phase.

**Alternatives considered**:
- Hand-author all 75 locations directly as YAML — rejected as impractical and error-prone at this scale, and strictly worse for reviewability than a deterministic, source-traceable script.
- Extend `sanitizeHtml.ts`'s allow-list to preserve `<a>`/`<span class>` markup found in a few source descriptions (e.g. Austria's kiosk-tutorial video link) — rejected for this feature; it would touch a deliberately locked-down, security-reviewed contract (`013-instructions-screen-fixes/contracts/sanitization-allowlist.md`) for a non-required nice-to-have. The existing sanitizer already strips unknown tags while preserving the surrounding plain text, so no content is lost, only the link's clickability — an acceptable, documented tradeoff. Can be revisited as its own small feature if product wants those links preserved.

## Decision 7: No Figma MCP gate required

**Decision**: This feature does not require the constitution's UI Rules Figma-confirmation gate.

**Rationale**: The only visual/layout change is removing carousel controls and rendering a continuous numbered list — this reuses `NumberedStep.svelte`'s existing styling (established and Figma-confirmed in `013-instructions-screen-fixes`) verbatim, with no new spacing/typography/token values introduced.
