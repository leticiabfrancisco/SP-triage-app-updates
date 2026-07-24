# Implementation Plan: Web Triage App — Phase 2 Core Flow Screens

**Branch**: `011-web-triage-core-screens` | **Date**: 2026-07-17 | **Spec**: `specs/011-web-triage-core-screens/spec.md`

**Input**: Feature specification from `/specs/011-web-triage-core-screens/spec.md`

## Summary

Adds the three core flow screens to `packages/triage-web` after the Phase 1 welcome screen: Country of Purchase (EU-27 dropdown pre-filled from the QR route param), Trip Details (departure country with smart default, cascading placeholder location dropdown, and a native date picker bounded to today..+12 months), and Instructions (decision-routed "send form to Planet" vs "digital customs" content combining text, image, and a Lottie animation with reduced-motion/failure fallback). All state lives in a new session-scoped Svelte store (`sessionStorage`-backed) so back-navigation and same-tab reloads restore prior answers, while a closed tab still resets the flow. No backend API is introduced.

## Technical Context

**Language/Version**: TypeScript 5.x, Svelte 4.x, SvelteKit 2.x (unchanged from Phase 1)

**Primary Dependencies**: Existing `@sveltejs/kit`, `svelte`, `accept-language-parser`, plus new `lottie-web` (direct API, no Svelte wrapper) for Instructions-screen animations

**Storage**: `sessionStorage` for the new in-session flow state (country of purchase, trip details) — distinct from Phase 1's `localStorage`-backed long-lived language preference; degrades to in-memory-only if unavailable

**Testing**: Vitest + `@testing-library/svelte` + `vitest-axe` (unchanged from Phase 1)

**Target Platform**: Mobile web (iOS Safari, Android Chrome), deployed to Vercel

**Project Type**: Web application (SvelteKit, client-only — no backend API for Phase 2, same as Phase 1)

**Performance Goals**: Preserve Phase 1's <3s initial load on 4G mobile; `lottie-web` imported only inside the Instructions screen so it never loads on the earlier screens

**Constraints**: Mobile-first (360px primary viewport), WCAG 2.1 AA, RTL support for Arabic, no cross-visit persistence (session-only flow state), 150-line file size cap (Constitution IV) driving translation-file and country-name-table splits

**Scale/Scope**: 3 new screens, ~20 new translation keys × 7 languages, 27 EU-27 country display names × 7 languages, a small hardcoded departure-location list, a 1-entry-per-language digital-customs constant, 3 routing-decision outcomes

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. SOLID Design | ✅ PASS | Routing decision, flow store, step guards, country names, and location data are each isolated single-purpose modules; screens compose shared `CountrySelect`/`LocationSelect`/`DatePicker`/`LottieBlock`/`BackButton` components |
| II. Test-First Development | ✅ PASS | `routing.ts`, `guards.ts`, `flowStore.ts`, and country/location lookup tables are pure and unit-testable before any UI; screen components tested with `@testing-library/svelte` + `vitest-axe` |
| III. Simplicity Over Complexity | ✅ PASS | Native `<input type="date">` instead of a calendar widget; `lottie-web` used directly instead of a heavier player wrapper; `history.back()` reused instead of a custom navigation stack |
| IV. File Size Discipline | ✅ PASS | Per-language translation bundles split by domain file (`countryOfPurchase.ts`, `tripDetails.ts`, `instructions.ts`, etc.) to stay under 150 lines each as new keys are added |
| V. Deliberate Design | ✅ PASS | Full research → data-model → contracts → quickstart pipeline completed before implementation (this document) |
| UI Rules (Figma MCP) | ✅ PASS | Figma frame references confirmed for all 3 screens — file `keKc1ANEdJPjyeAZI0B7oS` ("Shopper portal EU - Handoff"): Country of Purchase (node `18587:13885`), Trip Details (node `18587:13518`), Instructions (node `18587:13609`). Shared components (`CountrySelect`, `LocationSelect`, `DatePicker`, `LottieBlock`, `BackButton`) MUST derive colors/typography/spacing/tokens from these frames during implementation — no hardcoded HEX/spacing/font values. |

## Project Structure

### Documentation (this feature)

```text
specs/011-web-triage-core-screens/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   ├── routes.md
│   └── translation-keys.md
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
packages/triage-web/
├── package.json                      # + lottie-web dependency
├── src/
│   ├── lib/
│   │   ├── i18n/
│   │   │   └── translations/
│   │   │       ├── en/
│   │   │       │   ├── index.ts              # merges domain files into TranslationBundle
│   │   │       │   ├── common.ts             # existing header/language/error keys (moved)
│   │   │       │   ├── welcome.ts            # existing welcome.* keys (moved)
│   │   │       │   ├── countryOfPurchase.ts  # new
│   │   │       │   ├── tripDetails.ts        # new
│   │   │       │   └── instructions.ts       # new
│   │   │       ├── fr/  (same domain-file split)
│   │   │       ├── de/  (same domain-file split)
│   │   │       ├── es/  (same domain-file split)
│   │   │       ├── it/  (same domain-file split)
│   │   │       ├── pt/  (same domain-file split)
│   │   │       └── ar/  (same domain-file split)
│   │   ├── countries/
│   │   │   ├── eu27.ts                # existing, unchanged
│   │   │   └── names.ts               # new: EU-27 localized display names (7 langs)
│   │   ├── trip/
│   │   │   ├── locations.ts           # new: hardcoded DepartureLocation[] placeholder data
│   │   │   ├── digitalCustoms.ts      # new: static digital-customs country Set
│   │   │   └── routing.ts             # new: computeRoutingDecision()
│   │   ├── stores/
│   │   │   └── flowStore.ts           # new: sessionStorage-backed FlowState store
│   │   ├── flow/
│   │   │   └── guards.ts              # new: getRedirectPath() step-guard logic
│   │   └── components/
│   │       ├── Header.svelte          # existing, unchanged
│   │       ├── LanguageSheet.svelte   # existing, unchanged
│   │       ├── WelcomeScreen.svelte   # existing — CTA now navigates instead of no-op
│   │       ├── ErrorScreen.svelte     # existing, unchanged
│   │       ├── BackButton.svelte      # new: shared in-screen back control
│   │       ├── CountrySelect.svelte   # new: shared EU-27 dropdown (purchase + departure)
│   │       ├── LocationSelect.svelte  # new: cascading departure-location dropdown
│   │       ├── DatePicker.svelte      # new: native date input wrapper, min/max bounded
│   │       ├── LottieBlock.svelte     # new: lottie-web + reduced-motion/failure fallback
│   │       ├── CountryOfPurchaseScreen.svelte  # new
│   │       ├── TripDetailsScreen.svelte        # new
│   │       └── InstructionsScreen.svelte       # new
│   └── routes/
│       └── form-scan/
│           └── [country_code]/
│               ├── +page.svelte          # existing welcome screen
│               ├── +page.ts              # existing — country validation + load
│               ├── country-of-purchase/
│               │   ├── +page.svelte      # new
│               │   └── +page.ts          # new: passes countryCode through, no guard
│               ├── trip-details/
│               │   ├── +page.svelte      # new
│               │   └── +page.ts          # new: guard → redirect to country-of-purchase
│               └── instructions/
│                   ├── +page.svelte      # new
│                   └── +page.ts          # new: guard → redirect to earliest incomplete step
└── tests/
    ├── unit/
    │   ├── routing.test.ts             # new
    │   ├── guards.test.ts              # new
    │   ├── flowStore.test.ts           # new
    │   ├── locations.test.ts           # new
    │   ├── digitalCustoms.test.ts      # new
    │   ├── countryNames.test.ts        # new
    │   └── translationCoverage.test.ts # new — SC-015 key-coverage check across 7 langs
    └── component/
        ├── CountryOfPurchaseScreen.test.ts  # new (+ vitest-axe)
        ├── TripDetailsScreen.test.ts        # new (+ vitest-axe)
        ├── InstructionsScreen.test.ts       # new (+ vitest-axe)
        ├── LottieBlock.test.ts              # new (reduced-motion + failure fallback)
        └── BackButton.test.ts               # new
```

**Structure Decision**: Continues to build inside the existing `packages/triage-web` SvelteKit package from Phase 1 — no new package, no backend. New screens are added as sibling route segments nested under the already-validated `[country_code]` route. Existing per-language translation files are reorganized into per-domain sub-files (still exporting the same merged `TranslationBundle` shape) purely to satisfy the Constitution's 150-line file cap as Phase 2 keys are added; no consumer-facing API (`$t['key']`, `t` store) changes.

## Constitution Re-Check (Post Phase 1 Design)

| Principle | Status | Notes |
|-----------|--------|-------|
| I. SOLID Design | ✅ PASS | `routing.ts`, `guards.ts`, `flowStore.ts`, `locations.ts`, `digitalCustoms.ts`, and `names.ts` each have one reason to change; screen components delegate to shared `CountrySelect`/`LocationSelect`/`DatePicker`/`LottieBlock`/`BackButton` rather than duplicating markup |
| II. Test-First Development | ✅ PASS | Every pure module (routing, guards, store, lookup tables) and every new component has a corresponding test file planned before implementation (see Project Structure `tests/`) |
| III. Simplicity Over Complexity | ✅ PASS | No new i18n framework, no calendar-widget library, no custom navigation stack, no CMS/analytics (still out of scope per Assumptions) |
| IV. File Size Discipline | ✅ PASS | Domain-split translation files and single-purpose `lib/trip`/`lib/flow`/`lib/stores` modules keep every file well under 150 lines |
| V. Deliberate Design | ✅ PASS | research.md → data-model.md → contracts/ → quickstart.md all completed and cross-referenced before any code is written |
| UI Rules (Figma MCP) | ✅ PASS | Figma frame references confirmed for all 3 screens — file `keKc1ANEdJPjyeAZI0B7oS`: Country of Purchase (node `18587:13885`), Trip Details (node `18587:13518`), Instructions (node `18587:13609`). Screen components (T035, T050, T064) reference these nodes directly. |

## Complexity Tracking

No constitution violations — no entries required.

