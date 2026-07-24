# Phase 1 Data Model: Instructions Content Restructure

No backend/API changes. This feature changes one Keystatic collection's shape (`departureLocations`, grouped by country), one field's type (`customsApprovalSteps.locationCode`, relationship → text), extends one collection with two new optional fields (`routingOutcomeContent.animationPath`/`image`), and adds one new presentational component (`StepMedia.svelte`). `CustomsApprovalStep` (per-substep shape) is unchanged.

## DepartureLocation (runtime shape — unchanged)

```ts
// lib/trip/locations.ts — unchanged
type LocationType = 'airport' | 'train_station' | 'cruise_port' | 'dropbox' | 'other';

interface DepartureLocation {
  code: string;         // stable id, e.g. "madrid-t4"; FK used by CustomsApprovalStepsEntry.locationCode
  countryCode: string;  // e.g. "es"
  locationType: LocationType;
  name: string;         // untranslated proper noun
}
```

Every existing consumer (trip-details location picker, `customsApprovalSteps.server.ts`'s lookup) keeps consuming a flat `DepartureLocation[]` — grouping is a content-authoring change only (see Keystatic shape below).

## Keystatic content shape: `departureLocations` (CHANGED — grouped by country)

**Before** (one file per location, e.g. `content/departure-locations/madrid-t4.yaml`):
```yaml
code: madrid-t4
name: Madrid Terminal 4
country: es
locationType: airport
```

**After** (one file per country, e.g. `content/departure-locations/es.yaml`):
```yaml
country: es
locations:
  - code: madrid-t4
    name: Madrid Terminal 4
    locationType: airport
  - code: barcelona-t1
    name: Barcelona Terminal 1
    locationType: airport
  # ...remaining Spain locations
```

`departureLocations.server.ts`'s `fetchFromReader()` flattens every country entry's `locations[]` into the same flat `DepartureLocation[]` shape as before — see research.md Decision 3.

**Validation rules**:
- `code` MUST be unique across the entire collection (not just within a country), since it is the FK looked up by `customsApprovalSteps.locationCode` regardless of which country file it lives in.
- `country` MUST be a lowercase EU-27 ISO code (existing `EU_27_CODES` convention).
- `locationType` defaults to `'airport'` (matches all currently-known source data).

## CustomsApprovalStep (runtime shape — unchanged)

```ts
// lib/content/customsApprovalSteps.server.ts — unchanged
interface CustomsApprovalStep {
  heading: Record<string, string>;
  description: Record<string, string>;
  animationPath?: string;
  imageSrc?: string;
  referenceImageSrc?: string;
  referenceImageLabel?: Record<string, string>;
}
```

## Keystatic content shape: `customsApprovalSteps.locationCode` (CHANGED field type only)

**Before**: `fields.relationship({ collection: 'departureLocations' })` — pointed at a whole (per-location) `departureLocations` entry.

**After**: `fields.text({ label: 'Departure location code (must match a location code in Departure Locations)' })` — a plain string, e.g. `madrid-t4`, matching one `code` inside some country's `locations[]` array. The underlying YAML value (`locationCode: madrid-t4`) is unchanged for all 12 existing Spain `customs-approval-steps/*.yaml` files — **zero content-file edits required** for this change, only the schema field type declaration (see research.md Decision 1).

## RoutingOutcomeContent (runtime shape — EXTENDED)

```ts
// lib/content/routingOutcomeContent.server.ts
interface RoutingOutcomeContent {
  heading: Record<string, string>;
  body: Record<string, string>;
  shopperPortalUrl?: string;
  animationPath?: string;  // NEW (FR-004)
  imageSrc?: string;       // NEW (FR-004)
}
```

`STATIC_ROUTING_OUTCOME_FALLBACK`'s two hardcoded entries stay without `animationPath`/`imageSrc` (`undefined` — `StepMedia` renders nothing when both are absent, matching a location that "has no dedicated animation available" per the spec's existing Edge Cases convention).

## Keystatic content shape: `routingOutcomeContent` (EXTENDED)

```yaml
# content/routing-outcome-content/digital-customs.yaml (excerpt of new fields)
animationPath: /lottie/digital-customs-fill-form.lottie
image: # optional — omitted if no dedicated illustration exists
```

Both `digital-customs.yaml` and `send-to-planet.yaml` are edited in place to add `animationPath` (see research.md Decision 4 for the specific generic asset each uses); `image` is left unset for both (no dedicated static illustration exists beyond the generic Lottie animations, so the fallback tier after animation is the existing generic `PlaceholderBox`, not a photo).

## StepMedia (new component — presentation only, not CMS content)

Extracted from `CustomsApprovalCarousel.svelte`'s inline cascade (research.md Decision 5). Used by both a customs-approval sub-step and the final routing-outcome step.

```ts
// Props (StepMedia.svelte)
interface StepMediaProps {
  animationPath?: string;         // .lottie -> DotLottieBlock, else -> LottieBlock
  imageSrc?: string;               // shown if no animationPath, or as its failure fallback
  referenceImageSrc?: string;      // optional tappable overlay trigger (customs-approval sub-steps only)
  referenceImageLabel?: Record<string, string>;
}
```

**Fallback cascade** (unchanged behavior from the current carousel, just relocated): animation (if `animationPath` set) → `imageSrc` (as the animation's `fallbackSrc`, or shown directly if no `animationPath`) → generic `PlaceholderBox` (if both fail or neither is set). `referenceImageSrc`/`referenceImageLabel` render an independent `ReferenceImageViewer` trigger when present, exactly as today.

## InstructionsScreen numbering (behavioral change, no new type)

| Aspect | Before | After |
|---|---|---|
| Rendering | `NumberedStep(1)` wraps the whole `CustomsApprovalCarousel` (which internally paginates 1–2 sub-steps); `NumberedStep(2)` wraps `routingOutcomeContent` | One `NumberedStep(i)` per `customsApprovalSteps[i-1]` (i = 1..N), then one final `NumberedStep(N+1)` for `routingOutcomeContent` |
| Interaction | Carousel prev/next controls when 2 sub-steps exist | None — every sub-step is simultaneously visible/scrollable (FR-001) |
| Numbering source | Fixed at 1 and 2 | Computed from `customsApprovalSteps.length` (FR-003) |

## Content-generation script I/O (one-time tool — not a runtime data model)

Input: `specs/content/i18n/locales/{en,fr,de,es,it,pt}/concierge.json` (per-country `airports[].steps[1]` + `alt_*`), `specs/content/images/**`, `specs/content/airport-images/**`, `specs/content/animations/**`.

Output: `packages/triage-web/content/departure-locations/<country>.yaml` (new, per country), `packages/triage-web/content/customs-approval-steps/<locationCode>-customs.yaml` (new, per location), copied static assets under `packages/triage-web/static/{images/customs-approval,lottie}/`. See `contracts/content-generation-script.md` for the exact mapping contract.
