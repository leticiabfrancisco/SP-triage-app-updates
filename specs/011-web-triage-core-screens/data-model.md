# Data Model: Web Triage App — Phase 2 Core Flow Screens

**Feature**: 011-web-triage-core-screens | **Date**: 2026-07-17

## Entities

### FlowState (persisted store shape)

The single session-scoped record backing `lib/stores/flowStore.ts`, serialized as JSON under the `sessionStorage` key `triage-web-flow`.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `countryOfPurchase` | `string \| null` | No (null until set) | EU-27 code selected/confirmed on the Country of Purchase screen. Seeded from the QR route param on first entry. |
| `departureCountry` | `string \| null` | No | EU-27 code selected on Trip Details. Smart-defaulted from `countryOfPurchase` (see state transitions) until the shopper manually changes it. |
| `departureCountryManuallySet` | `boolean` | Yes (default `false`) | `true` once the shopper has explicitly changed the departure country; stops the smart default from overwriting it. |
| `departureLocation` | `string \| null` | No | Selected `DepartureLocation.code`, scoped to `departureCountry`. |
| `departureDate` | `string \| null` (ISO `YYYY-MM-DD`) | No | Selected departure date; must fall within today..+12 months. |

**Validation rules**:
- `countryOfPurchase` and `departureCountry`, when non-null, must be a member of `EU_27_CODES` (reuse Phase 1's `isValidEU27`).
- `departureLocation`, when non-null, must reference a `DepartureLocation` whose `countryCode` equals the current `departureCountry`.
- `departureDate`, when non-null, must be `>= today` and `<= today + 12 months`.

**State transitions**:
- **Country of Purchase confirmed** → `countryOfPurchase` set. If `departureCountryManuallySet` is `false`, `departureCountry` is (re)synced to the same value (smart default).
- **Shopper manually changes departure country** (Trip Details) → `departureCountry` updated, `departureCountryManuallySet` set to `true` (from then on, changes to `countryOfPurchase` no longer overwrite `departureCountry`), and `departureLocation` cleared (FR-031).
- **Shopper changes departure country again (already manual)** → `departureLocation` cleared each time the country changes, regardless of manual flag.
- **Reset** (not used by any current flow, provided for tests/future use) → all fields return to their initial `null`/`false` state.

**Persistence contract**: Read/write helpers degrade gracefully (try/catch around `sessionStorage`, mirroring `lib/i18n/store.ts`'s `safeSetItem`) so the app still functions (in-memory only, no cross-reload persistence) if `sessionStorage` is unavailable (e.g., private browsing restrictions).

---

### CountryOfPurchase (derived concept, not a separate storage record)

The EU-27 country where the shopper made their purchase — modeled simply as `FlowState.countryOfPurchase`. Initial value comes from the `[country_code]` route param (already validated by the existing Phase 1 `+page.ts` loader for the welcome screen); the Country of Purchase screen re-validates and lets the shopper override it.

---

### TripDetails (derived concept, not a separate storage record)

Composed of `FlowState.departureCountry`, `FlowState.departureLocation`, and `FlowState.departureDate`. Treated as "complete" only when all three are non-null and pass their individual validation rules above (used by both the Trip Details screen's Continue-button enablement and the step guard in Research Task 5).

---

### DepartureLocation

A placeholder location record associated with exactly one EU-27 country, used to populate the cascading location dropdown.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `code` | `string` | Yes | Stable identifier for this location (e.g., `'madrid-airport'`). Unique across all locations. |
| `countryCode` | `string` | Yes | EU-27 code this location belongs to. |
| `name` | `Record<languageCode, string>` | Yes | Localized display name, one entry per supported language (English fallback required). |

**Validation rules**:
- `code` must be unique.
- `countryCode` must be a member of `EU_27_CODES`.
- `name.en` must be present (English fallback, matching the Phase 1 translation convention).

**Relationships**: Many `DepartureLocation` records per `countryCode`; zero is valid (renders the disabled "No locations available" state per FR-032).

---

### DigitalCustomsCountriesList

A static set of EU-27 country codes considered to have digital customs integration for this phase.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| (module-level constant) | `Set<string>` | Yes | Placeholder membership (e.g., `{'es'}` per spec Assumptions), hardcoded in `lib/trip/digitalCustoms.ts`. |

**Validation rules**: Every member must be a valid EU-27 code.

---

### RoutingDecision

A computed value, never persisted, derived from `FlowState` whenever the Instructions screen is reached.

| Input | Type |
|-------|------|
| `countryOfPurchase` | `string` |
| `departureCountry` | `string` |
| `digitalCustomsCountries` | `Set<string>` |

**Output**: `'send-to-planet' \| 'digital-customs'`

**Truth table** (implements FR-035):

| `departureCountry === countryOfPurchase`? | `countryOfPurchase` in digital-customs list? | Result |
|---|---|---|
| No | — | `send-to-planet` |
| Yes | No | `send-to-planet` |
| Yes | Yes | `digital-customs` |

**Relationships**: Consumed only by the Instructions screen to select which path-specific translation keys (heading/body/image/Lottie) to render, alongside the always-shown generic "customs approval" block.

---

### SupportedLanguage / LanguagePreference / TranslationBundle (reused from Phase 1)

Unchanged from `specs/010-web-triage-app/data-model.md`. Phase 2 extends `TranslationBundle`'s `TranslationKey` union with new domain keys (Country of Purchase, Trip Details, Instructions screens — see `contracts/`) but does not change the resolution/storage mechanics of language preference.
