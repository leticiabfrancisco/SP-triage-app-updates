# Phase 1 Data Model: Web Triage App — Phase 3 Infrastructure Integrations

All entities here are additive to the Phase 2 model (`specs/011-web-triage-core-screens/data-model.md`), except `DepartureLocation.name` which changes shape (see below). None are persisted client-side beyond the existing `FlowState` (unchanged).

## Managed Departure Location

Source of truth: Keystatic collection `departureLocations` (replaces the hardcoded `DEPARTURE_LOCATIONS` array from Phase 2, which becomes the static fallback dataset). Field shape and seed content cross-referenced against `concierge.json` (the real-world content shape used by the existing Planet CMS) — see spec.md Clarifications, Session 2026-07-17.

| Field | Type | Notes |
|---|---|---|
| `code` (slug) | string | Stable identifier, e.g. `madrid-t1` (matches `concierge.json`'s airport/location `id`); used as the `<option value>` and as the key persisted in `FlowState.departureLocation`, and as the key for `Managed Customs Approval Steps` below |
| `country` | EU-27 country code (select field) | Which departure-country dropdown bucket this location appears under (FR-044). This is a **display grouping**, not necessarily the location's own real-world country — cross-border locations (e.g. a Swiss train station relevant to French shoppers) MAY be grouped under a different EU-27 country's bucket, matching `concierge.json`'s existing convention |
| `locationType` | select: `airport` \| `train_station` \| `cruise_port` \| `dropbox` \| `other` | Matches the variety of non-airport entries observed in `concierge.json` (e.g. "Dropboxes", "Other", "Geneva Train Station") |
| `name` | single text field | Untranslated display name (e.g. `Madrid Terminal 1`); NOT per-language — location names are proper nouns shown identically regardless of UI language (decision reverses the original per-language plan; see spec.md Clarifications) |
| *(publish state)* | Keystatic-managed | Unpublished/removed entries simply do not appear in the Reader API's `all()`/`list()` result (FR-046, Edge Case: removed location no longer offered) |

**Validation rules**: `country` MUST be one of the existing EU-27 codes (`lib/countries/eu27.ts`); `locationType` MUST be one of the five enum values; `name` MUST be non-empty.

**Out of scope for this phase**: `concierge.json`'s `country_specific_flow` override (an alternate `has_two_baggage_flows` + steps set seen for a small number of locations, e.g. Schiphol, Prague) is NOT modeled — deferred to a future phase (spec.md Clarifications).

**Mapped runtime shape** (consumed by `LocationSelect.svelte`; `name` is no longer a `Record<string, string>`):
```ts
interface DepartureLocation {
  code: string;
  countryCode: string;
  locationType: 'airport' | 'train_station' | 'cruise_port' | 'dropbox' | 'other';
  name: string;
}
```

## Managed Customs Approval Steps

Source of truth: Keystatic collection `customsApprovalSteps`, one entry per `DepartureLocation.code` (1:1). Replaces the Phase 2 hardcoded generic `customsApproval` translation block. Rendered by `InstructionsScreen.svelte` as a horizontal carousel — most locations have exactly one sub-step; locations with distinct before-security/after-security customs points (matching `concierge.json`'s primary/`alt_*` step-field pattern) have two.

| Field | Type | Notes |
|---|---|---|
| `locationCode` | relationship → `departureLocations.code` | Foreign key to `DepartureLocation.code` (Keystatic relationship field, not a plain string slug) |
| `steps` | array (min 1, max 2) of sub-step objects | One sub-step per carousel card |
| `steps[].heading` | object, per-language text (`en`/`fr`/`de`/`es`/`it`/`pt`/`ar`) | e.g. "Get Customs approval at DIVA kiosk" — this is genuinely shopper-facing instructional copy, so (unlike location `name`) it keeps per-language translation, per FR-057 |
| `steps[].description` | object, per-language text | e.g. location detail ("Departures area, 3rd floor...") |
| `steps[].animationPath` | text field (optional) | Path to a Lottie JSON asset under `static/lottie/`, consumed by the existing `LottieBlock.svelte` unchanged |
| `steps[].image` | Keystatic image field (optional) | Static illustration, used when no animation is set |
| `steps[].referenceImage` | Keystatic image field (optional) | Maps to `concierge.json`'s `additional_image` — shown when the shopper taps "See Customs location" |
| `steps[].referenceImageLabel` | object, per-language text (optional) | Maps to `concierge.json`'s `additional_image_label` (button/link text, e.g. "Click here to see the DIVA kiosk") |

**Validation rules**: `steps` MUST have 1 or 2 entries; each sub-step's `heading.en`/`description.en` MUST be present (English fallback, FR-057); `referenceImageLabel`, when set, requires `referenceImage` to also be set (and vice versa).

**Mapped runtime shape** (consumed by `InstructionsScreen.svelte`'s carousel):
```ts
interface CustomsApprovalStep {
  heading: Record<string, string>;
  description: Record<string, string>;
  animationPath?: string;
  imageSrc?: string;
  referenceImageSrc?: string;
  referenceImageLabel?: Record<string, string>;
}
```

## Managed Routing Outcome Content

Source of truth: Keystatic collection `routingOutcomeContent`, with exactly two entries keyed by the existing `RoutingDecision` values from `011-web-triage-core-screens/data-model.md` (`'digital-customs'` | `'send-to-planet'` — internal enum values are unchanged; only the shopper-facing copy for `'digital-customs'` changes to "keep the form" messaging, per spec.md Clarifications). Replaces the Phase 2 hardcoded `pathInstructions.*` translation keys. Shared across all locations for a given outcome — NOT per-location.

| Field | Type | Notes |
|---|---|---|
| `outcome` (slug) | `'digital-customs'` \| `'send-to-planet'` | Matches `RoutingDecision`'s two possible values — no new routing outcomes are introduced |
| `heading` | object, per-language text | FR-045 |
| `body` | object, per-language text | FR-045. For `'digital-customs'`, this is the "keep the paper form, no mailing required" copy; for `'send-to-planet'`, this is the "mail the stamped form to Planet" copy (plain instructional text — the Figma design's "Upload stamped form" self-service button is explicitly deferred, FR-045/spec.md Clarifications) |
| `shopperPortalUrl` (`'digital-customs'` entry only) | text field (URL) | External Shopper Portal URL (e.g. `https://shopperportal.weareplanet.com/`) shown as an "Add refund details" link — CMS-configurable per FR-059, not hardcoded |

**Validation rules**: `heading.en`/`body.en` MUST be present (English fallback, FR-057); exactly the two entries `digital-customs` and `send-to-planet` MUST exist; `shopperPortalUrl` MUST be present and a valid absolute URL for the `digital-customs` entry.

**Mapped runtime shape** (consumed by `InstructionsScreen.svelte` in place of `$t[...]` lookups):
```ts
interface RoutingOutcomeContent {
  heading: Record<string, string>;
  body: Record<string, string>;
  shopperPortalUrl?: string; // present only for the 'digital-customs' ("keep the form") outcome
}
```

## Detected Departure Country

In-memory only (never persisted) — the output of the geolocation cascade (`lib/geolocation/cascade.ts`), recomputed each time Trip Details loads.

| Field | Type | Notes |
|---|---|---|
| `source` | `'session' \| 'server-ip' \| 'device' \| 'country-of-purchase'` | Which cascade step (FR-049) produced the result; used only for analytics context (FR-054-adjacent) and debugging, never shown to the shopper |
| `countryCode` | EU-27 country code | The resolved default to pre-fill in `TripDetailsScreen.svelte`, only applied when `!state.departureCountryManuallySet` |

**Validation/behavior rules**:
- Resolution MUST stop at the first step (in order: `session` → `server-ip` → `device` → `country-of-purchase`) that yields a code in the existing EU-27 list (FR-049, FR-051).
- MUST NOT overwrite `FlowState.departureCountry` once `departureCountryManuallySet` is `true` (FR-052, reuses the existing Phase 2 flag/rule from `flowStore.ts` — no new field needed).
- Resolution of the `device` step MUST be permission-gated and non-blocking (FR-050); a denied/failed/timed-out attempt resolves to `null` for that step, not an error.
- On each Trip Details load within a session, the cascade re-evaluates from scratch unless `departureCountryManuallySet` is already `true`; a prior non-manual default MAY change on re-evaluation (FR-049).

## Flow Analytics Event

In-memory / network-only (sent to PostHog, nothing stored client-side per FR-058) — defined in `lib/analytics/events.ts`.

| Field | Type | Notes |
|---|---|---|
| `name` | one of: `welcome_viewed`, `language_selected`, `country_of_purchase_selected`, `trip_details_submitted`, `instructions_viewed`, `routing_outcome_reached` | Covers FR-053's minimum event set |
| `properties` | plain object, event-specific | e.g. `country_of_purchase_selected` includes `{ countryCode }`; `routing_outcome_reached` includes `{ outcome: 'digital-customs' \| 'send-to-planet' }` (FR-054) |
| *(no `distinct_id` field is ever explicitly set/persisted)* | — | PostHog's anonymous, memory-persisted ID is used implicitly (research.md Decision 6) |

**Validation rules**: `properties` MUST NOT include any of the directly-identifying fields prohibited by FR-056 (name, exact address, payment details) — by construction, only country/location codes and routing outcomes (already shopper-selected, in-flow data) are ever included; this is enforced as an allowlist (the event catalogue table in `contracts/analytics-events.md`), not a denylist.

**Session correlation (FR-053/FR-058)**: Funnel/drop-off reconstruction relies on PostHog's `persistence: 'memory'` anonymous ID, which survives client-side SvelteKit navigation within one continuous browser session (welcome → country of purchase → trip details → instructions) but resets on a full page reload or new tab. Delivery is best-effort — an event fired immediately before the shopper closes the tab or navigates away MAY be lost; this is acceptable since analytics is never blocking/critical to the shopper flow (FR-055).
