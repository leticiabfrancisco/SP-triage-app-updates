---

description: "Task list for Web Triage App — Phase 2 Core Flow Screens"
---

# Tasks: Web Triage App — Phase 2 Core Flow Screens

**Input**: Design documents from `/specs/011-web-triage-core-screens/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/routes.md](./contracts/routes.md), [contracts/translation-keys.md](./contracts/translation-keys.md), [quickstart.md](./quickstart.md)

**Tests**: Included. The project constitution (Principle II: Test-First Development) and plan.md's Project Structure explicitly enumerate unit and component test files as deliverables, so tests are written before their corresponding implementation in each phase.

**Organization**: Tasks are grouped by user story (from spec.md) to enable independent implementation and testing of each story. All paths are relative to the repository root unless otherwise noted.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3, US4)
- Exact file paths are included in every task description

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add the one new dependency and scaffold the new module directories used across every story.

- [X] T001 Add `lottie-web` runtime dependency to `packages/triage-web/package.json` and run `pnpm install` from the repo root (per plan.md Technical Context)
- [X] T002 [P] Create empty directories `packages/triage-web/src/lib/trip/`, `packages/triage-web/src/lib/flow/`, `packages/triage-web/src/lib/stores/`
- [X] T003 [P] Create empty per-language folders for the translation domain split: `packages/triage-web/src/lib/i18n/translations/{en,fr,de,es,it,pt,ar}/`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core modules and shared components that every user story depends on (flow state, step guards, routing logic, country/location data, translation restructuring, shared `CountrySelect`/`BackButton`).

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

### Tests for Foundational ⚠️

> Write these tests FIRST, ensure they FAIL before implementing the corresponding modules below.

- [X] T004 [P] Unit test for EU-27 country name lookup in `packages/triage-web/tests/unit/countryNames.test.ts` (every EU-27 code has a non-empty name in all 7 languages)
- [X] T005 [P] Unit test for the flow store in `packages/triage-web/tests/unit/flowStore.test.ts` (setters, smart-default sync/override rule, sessionStorage persistence, safe degradation when storage is unavailable)
- [X] T006 [P] Unit test for step guards in `packages/triage-web/tests/unit/guards.test.ts` (`getRedirectPath` returns the earliest incomplete step across all `FlowState` completeness combinations, including a direct jump to `instructions` with fully empty state)
- [X] T007 [P] Unit test for departure locations data in `packages/triage-web/tests/unit/locations.test.ts` (unique `code` values, every `countryCode` is a valid EU-27 code, `name.en` present for every entry)
- [X] T008 [P] Unit test for the digital-customs list in `packages/triage-web/tests/unit/digitalCustoms.test.ts` (every member is a valid EU-27 code)
- [X] T009 [P] Unit test for the routing decision in `packages/triage-web/tests/unit/routing.test.ts` (all three truth-table combinations from data-model.md: mismatched countries, matching non-digital country, matching digital country)

### Implementation for Foundational

- [X] T010 [P] Split `packages/triage-web/src/lib/i18n/translations/en.ts` into `translations/en/common.ts` (header/language/error keys), `translations/en/welcome.ts` (welcome.* keys), and `translations/en/index.ts` (barrel merging both into the existing `TranslationBundle` shape); delete the old `en.ts`
- [X] T011 [P] Same split for `fr.ts` → `translations/fr/{common,welcome,index}.ts`; delete old `fr.ts`
- [X] T012 [P] Same split for `de.ts` → `translations/de/{common,welcome,index}.ts`; delete old `de.ts`
- [X] T013 [P] Same split for `es.ts` → `translations/es/{common,welcome,index}.ts`; delete old `es.ts`
- [X] T014 [P] Same split for `it.ts` → `translations/it/{common,welcome,index}.ts`; delete old `it.ts`
- [X] T015 [P] Same split for `pt.ts` → `translations/pt/{common,welcome,index}.ts`; delete old `pt.ts`
- [X] T016 [P] Same split for `ar.ts` → `translations/ar/{common,welcome,index}.ts`; delete old `ar.ts`
- [X] T017 Update imports in `packages/triage-web/src/lib/i18n/store.ts` to reference `translations/{lang}/index` instead of the deleted flat `translations/{lang}.ts` files (depends on T010-T016)
- [X] T018 [P] Implement `packages/triage-web/src/lib/countries/names.ts` — `Record<languageCode, Record<eu27Code, string>>` of localized EU-27 display names for all 7 languages (makes T004 pass)
- [X] T019 [P] Implement `packages/triage-web/src/lib/stores/flowStore.ts` — `FlowState` writable store, `setCountryOfPurchase`, `setDepartureCountry(code, manual)`, `setDepartureLocation`, `setDepartureDate`, `readFlowState()`, `sessionStorage`-backed under key `triage-web-flow` with safe try/catch read/write mirroring `lib/i18n/store.ts`'s `safeSetItem` pattern (makes T005 pass)
- [X] T020 [P] Implement `packages/triage-web/src/lib/flow/guards.ts` — pure `getRedirectPath(countryCode, state, currentStep): string | null` per contracts/routes.md (makes T006 pass)
- [X] T021 [P] Implement `packages/triage-web/src/lib/trip/locations.ts` — hardcoded `DepartureLocation[]` placeholder list spanning a handful of EU-27 countries, each with a `Record<languageCode,string>` localized name (makes T007 pass)
- [X] T022 [P] Implement `packages/triage-web/src/lib/trip/digitalCustoms.ts` — static `Set<string>` placeholder membership (e.g. `{'es'}`) (makes T008 pass)
- [X] T023 Implement `packages/triage-web/src/lib/trip/routing.ts` — `computeRoutingDecision()` per the data-model.md truth table (makes T009 pass; depends on T022 for the digital-customs `Set` shape)
- [X] T024 [P] Implement shared `packages/triage-web/src/lib/components/BackButton.svelte` — calls `history.back()`, 44×44 minimum touch target, accessible label sourced from translations
- [X] T025 [P] Implement shared `packages/triage-web/src/lib/components/CountrySelect.svelte` — EU-27 dropdown using `lib/countries/names.ts`, accepts a label prop, reused for both country-of-purchase and departure-country selections (depends on T018)

**Checkpoint**: Foundation ready — user story implementation can now begin.

---

## Phase 3: User Story 1 - Shopper Selects Country of Purchase (Priority: P1) 🎯 MVP

**Goal**: Replace the Phase 1 no-op "Start" button with navigation to a new Country of Purchase screen, pre-filled from the QR route param, that lets the shopper confirm or change the value and carry it forward.

**Independent Test**: Load `/form-scan/es`, tap "Start", verify the dropdown shows Spain pre-selected with "Continue" already enabled, change the selection, and confirm "Continue" carries the new value forward.

### Tests for User Story 1 ⚠️

- [X] T026 [P] [US1] Component test (+ `vitest-axe`) for `CountryOfPurchaseScreen` in `packages/triage-web/tests/component/CountryOfPurchaseScreen.test.ts` (pre-fill from route param, override to another EU-27 country via keyboard only (`Tab`/arrow keys/`Enter`), Continue enabled by default, back button present and keyboard-activatable, zero a11y violations) — satisfies FR-043

### Implementation for User Story 1

- [X] T027 [P] [US1] Add `countryOfPurchase.ts` translation domain file (`heading`, `subtitle`, `label`, `continue`, `back`) for `en` in `packages/triage-web/src/lib/i18n/translations/en/countryOfPurchase.ts`
- [X] T028 [P] [US1] Same keys for `fr` in `packages/triage-web/src/lib/i18n/translations/fr/countryOfPurchase.ts`
- [X] T029 [P] [US1] Same keys for `de` in `packages/triage-web/src/lib/i18n/translations/de/countryOfPurchase.ts`
- [X] T030 [P] [US1] Same keys for `es` in `packages/triage-web/src/lib/i18n/translations/es/countryOfPurchase.ts`
- [X] T031 [P] [US1] Same keys for `it` in `packages/triage-web/src/lib/i18n/translations/it/countryOfPurchase.ts`
- [X] T032 [P] [US1] Same keys for `pt` in `packages/triage-web/src/lib/i18n/translations/pt/countryOfPurchase.ts`
- [X] T033 [P] [US1] Same keys for `ar` in `packages/triage-web/src/lib/i18n/translations/ar/countryOfPurchase.ts`
- [X] T034 [US1] Update all 7 language `index.ts` barrels (`translations/{en,fr,de,es,it,pt,ar}/index.ts`) to merge the new `countryOfPurchase` domain file into `TranslationBundle` (depends on T027-T033)
- [X] T035 [US1] Implement `packages/triage-web/src/lib/components/CountryOfPurchaseScreen.svelte` — heading/subtitle, `CountrySelect` pre-filled from `countryCode`, `BackButton`, Continue button (enabled by default), calls `flowStore.setCountryOfPurchase(...)` then `goto('trip-details')`; layout/styling per Figma node `18587:13885` (file `keKc1ANEdJPjyeAZI0B7oS`, "Shopper portal EU - Handoff") (depends on T024, T025, T034; makes T026 pass)
- [X] T036 [US1] Update `packages/triage-web/src/lib/components/WelcomeScreen.svelte` so the primary CTA button navigates to the `country-of-purchase` route instead of doing nothing (FR-025)
- [X] T037 [US1] Create `packages/triage-web/src/routes/form-scan/[country_code]/country-of-purchase/+page.ts` — passes `countryCode` through from the parent route, no guard (per contracts/routes.md)
- [X] T038 [US1] Create `packages/triage-web/src/routes/form-scan/[country_code]/country-of-purchase/+page.svelte` rendering `CountryOfPurchaseScreen` with the load data (depends on T035, T037)

**Checkpoint**: User Story 1 is fully functional and independently testable — "Start" leads to a working Country of Purchase screen.

---

## Phase 4: User Story 2 - Shopper Enters Trip Details (Priority: P1)

**Goal**: Trip Details screen with a departure country dropdown (smart-defaulted from country of purchase), a cascading departure location dropdown, and a date picker bounded to today..+12 months, with Continue gated on all three fields being valid.

**Independent Test**: Reach Trip Details, verify the smart default, switch departure country and confirm the location list updates (and clears any prior selection), pick a date, and confirm "Continue" is only enabled once all three fields are set.

### Tests for User Story 2 ⚠️

- [X] T039 [P] [US2] Component test (+ `vitest-axe`) for `TripDetailsScreen` in `packages/triage-web/tests/component/TripDetailsScreen.test.ts` (smart default from country of purchase, manual-override persistence, location list cascades and clears on country change, disabled "No locations available" state, date bounds today..+12mo, Continue gating, back button, full keyboard-only completion of all 3 fields via `user-event` tab/keyboard sequences, zero a11y violations) — satisfies FR-043

### Implementation for User Story 2

- [X] T040 [P] [US2] Add `tripDetails.ts` translation domain file (`heading`, `departureCountry.label`, `departureLocation.label`, `departureLocation.empty`, `departureDate.label`, `continue`, `back`) for `en` in `packages/triage-web/src/lib/i18n/translations/en/tripDetails.ts`
- [X] T041 [P] [US2] Same keys for `fr` in `packages/triage-web/src/lib/i18n/translations/fr/tripDetails.ts`
- [X] T042 [P] [US2] Same keys for `de` in `packages/triage-web/src/lib/i18n/translations/de/tripDetails.ts`
- [X] T043 [P] [US2] Same keys for `es` in `packages/triage-web/src/lib/i18n/translations/es/tripDetails.ts`
- [X] T044 [P] [US2] Same keys for `it` in `packages/triage-web/src/lib/i18n/translations/it/tripDetails.ts`
- [X] T045 [P] [US2] Same keys for `pt` in `packages/triage-web/src/lib/i18n/translations/pt/tripDetails.ts`
- [X] T046 [P] [US2] Same keys for `ar` in `packages/triage-web/src/lib/i18n/translations/ar/tripDetails.ts`
- [X] T047 [US2] Update all 7 language `index.ts` barrels to merge the new `tripDetails` domain file into `TranslationBundle` (depends on T040-T046)
- [X] T048 [P] [US2] Implement `packages/triage-web/src/lib/components/LocationSelect.svelte` — cascading dropdown filtered by the current departure country from `lib/trip/locations.ts`; renders each location's `name[currentLanguage]` (falling back to `name.en`) per FR-041 localization; renders the disabled "No locations available" state per FR-032 when the filtered list is empty
- [X] T049 [P] [US2] Implement `packages/triage-web/src/lib/components/DatePicker.svelte` — native `<input type="date">` with `min` = today and `max` = today+12 months, bindable ISO (`YYYY-MM-DD`) value
- [X] T050 [US2] Implement `packages/triage-web/src/lib/components/TripDetailsScreen.svelte` — departure `CountrySelect` wired to the smart-default/manual-override rule, `LocationSelect`, `DatePicker`, `BackButton`, Continue gated until all three fields are valid, calls the relevant `flowStore` setters then `goto('instructions')`; layout/styling per Figma node `18587:13518` (file `keKc1ANEdJPjyeAZI0B7oS`) (depends on T024, T025, T047, T048, T049; makes T039 pass)
- [X] T051 [US2] Create `packages/triage-web/src/routes/form-scan/[country_code]/trip-details/+page.ts` — client-side guard via `lib/flow/guards.ts` (browser-only check) redirecting to `country-of-purchase` when `countryOfPurchase` is not yet set (per contracts/routes.md)
- [X] T052 [US2] Create `packages/triage-web/src/routes/form-scan/[country_code]/trip-details/+page.svelte` rendering `TripDetailsScreen` with the load data (depends on T050, T051)

**Checkpoint**: User Stories 1 AND 2 both work independently — the flow now reaches a fully validated Trip Details screen.

---

## Phase 5: User Story 3 - Shopper Sees Decision-Routed Instructions (Priority: P1)

**Goal**: Instructions screen that silently computes the routing decision and renders the generic "customs approval" block followed by the correct path-specific block (text + image + Lottie/fallback).

**Independent Test**: Drive trip details through all three routing combinations (matching digital country, matching non-digital country, mismatched countries) and confirm the correct instruction path renders each time.

### Tests for User Story 3 ⚠️

- [X] T053 [P] [US3] Component test (+ `vitest-axe`) for `InstructionsScreen` in `packages/triage-web/tests/component/InstructionsScreen.test.ts` (all three routing combinations render the correct path, generic block always renders first, back button present and keyboard-activatable, zero a11y violations) — satisfies FR-043
- [X] T054 [P] [US3] Component test for `LottieBlock` in `packages/triage-web/tests/component/LottieBlock.test.ts` (`prefers-reduced-motion: reduce` shows static fallback with no animation, `loadAnimation`/`data_failed` failure shows the same fallback, reserved container size prevents layout shift in both cases)

### Implementation for User Story 3

- [X] T055 [P] [US3] Add `instructions.ts` translation domain file (`customsApproval.heading`, `customsApproval.body`, `sendToPlanet.heading`, `sendToPlanet.body`, `digitalCustoms.heading`, `digitalCustoms.body`, `lottie.fallbackAlt`, `back`) for `en` in `packages/triage-web/src/lib/i18n/translations/en/instructions.ts`
- [X] T056 [P] [US3] Same keys for `fr` in `packages/triage-web/src/lib/i18n/translations/fr/instructions.ts`
- [X] T057 [P] [US3] Same keys for `de` in `packages/triage-web/src/lib/i18n/translations/de/instructions.ts`
- [X] T058 [P] [US3] Same keys for `es` in `packages/triage-web/src/lib/i18n/translations/es/instructions.ts`
- [X] T059 [P] [US3] Same keys for `it` in `packages/triage-web/src/lib/i18n/translations/it/instructions.ts`
- [X] T060 [P] [US3] Same keys for `pt` in `packages/triage-web/src/lib/i18n/translations/pt/instructions.ts`
- [X] T061 [P] [US3] Same keys for `ar` in `packages/triage-web/src/lib/i18n/translations/ar/instructions.ts`
- [X] T062 [US3] Update all 7 language `index.ts` barrels to merge the new `instructions` domain file into `TranslationBundle` (depends on T055-T061)
- [X] T063 [US3] Implement `packages/triage-web/src/lib/components/LottieBlock.svelte` — `lottie-web` `loadAnimation()`, `window.matchMedia('(prefers-reduced-motion: reduce)')` check before loading, static `<img>` fallback on reduced-motion or load failure, fixed-size reserved container (depends on T001; makes T054 pass)
- [X] T064 [US3] Implement `packages/triage-web/src/lib/components/InstructionsScreen.svelte` — computes the `RoutingDecision` via `lib/trip/routing.ts` from the current flow state, renders the generic `customsApproval` block followed by the path-specific block (heading, body, image, `LottieBlock`), includes `BackButton`; layout/styling per Figma node `18587:13609` (file `keKc1ANEdJPjyeAZI0B7oS`) (depends on T023, T024, T062, T063; makes T053 pass)
- [X] T065 [US3] Create `packages/triage-web/src/routes/form-scan/[country_code]/instructions/+page.ts` — client-side guard via `lib/flow/guards.ts` redirecting to the earliest incomplete step (`trip-details` or `country-of-purchase`) per contracts/routes.md
- [X] T066 [US3] Create `packages/triage-web/src/routes/form-scan/[country_code]/instructions/+page.svelte` rendering `InstructionsScreen` with the load data (depends on T064, T065)

**Checkpoint**: User Stories 1, 2, and 3 all work independently — the complete core flow (Start → Country of Purchase → Trip Details → Instructions) is deliverable end-to-end.

---

## Phase 6: User Story 4 - Shopper Navigates Back Through the Flow (Priority: P2)

**Goal**: Confirm that the in-screen back control and the browser back button both restore prior selections, and that direct URL access to a later screen without completing earlier ones redirects to the earliest incomplete step.

**Independent Test**: Complete Country of Purchase and Trip Details, navigate back one or two screens, and confirm all fields still show the shopper's prior selections; then directly edit the URL to jump to a later screen and confirm the redirect.

**Note**: The underlying mechanics (session-scoped `flowStore` persistence from T019, `BackButton` from T024, and step guards from T020) are already implemented in the Foundational phase and wired into every screen built in US1-US3. This phase adds the tests/verification that specifically exercise the cross-story back-navigation and redirect behavior.

### Tests for User Story 4 ⚠️

- [X] T067 [P] [US4] Component test for shared `BackButton` in `packages/triage-web/tests/component/BackButton.test.ts` (renders with an accessible label and 44×44 touch target, invokes `history.back()` on activation)
- [X] T068 [US4] Extend `CountryOfPurchaseScreen.test.ts` (T026) and `TripDetailsScreen.test.ts` (T039) with cases that seed `sessionStorage`/`flowStore` state before mount and assert every field renders pre-populated (simulating arrival via back-navigation), satisfying SC-012

### Verification for User Story 4

- [X] T069 [US4] Manually run quickstart.md Scenario 5 (Back Navigation Preserves State) and Scenario 6 (Direct URL Access Redirects to Earliest Incomplete Step) against `pnpm dev` and record the results

**Checkpoint**: All four user stories are independently functional and verified.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Final coverage and validation spanning all three new screens.

- [X] T070 [P] Unit test `packages/triage-web/tests/unit/translationCoverage.test.ts` — every `TranslationKey` has a non-empty value in all 7 language bundles, and every EU-27 code has an entry in `lib/countries/names.ts` for all 7 languages (SC-015)
- [X] T071 [P] RTL QA pass: switch to Arabic and review all three new screens (Country of Purchase, Trip Details, Instructions) at 320px, 360px, and 600px viewports for correct mirroring and no layout breakage (SC-014, quickstart.md Scenario 7)
- [X] T072 [P] Run the full `vitest-axe` suite (`pnpm test`) across the three new screen components and fix any reported violations (SC-013)
- [X] T073 Run quickstart.md Scenarios 1-4 end-to-end against `pnpm dev` and confirm SC-009, SC-010, and SC-011 outcomes

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately.
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational only.
- **User Story 2 (Phase 4)**: Depends on Foundational only; not blocked by US1, but its independent test scenario assumes a country of purchase already exists (either seeded directly in a test or reached via US1's screen).
- **User Story 3 (Phase 5)**: Depends on Foundational only; its independent test scenario assumes trip details already exist (either seeded directly or reached via US1+US2).
- **User Story 4 (Phase 6)**: Depends on Foundational (flowStore, guards, BackButton) and on the screens built in US1-US3 existing to navigate between.
- **Polish (Phase 7)**: Depends on all prior phases being complete.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories — can be built and demoed standalone (route reachable directly from the welcome screen).
- **US2 (P1)**: Functionally reachable only after US1 sets `countryOfPurchase`, but its unit/component tests can seed `flowStore` state directly without requiring US1's UI to exist first.
- **US3 (P1)**: Functionally reachable only after US2 sets trip details, but likewise independently testable via seeded state.
- **US4 (P2)**: Verifies behavior that spans US1-US3; naturally sequenced last.

### Within Each User Story

- Tests are written first and must fail before implementation.
- Translation domain files (all 7 languages) before the barrel `index.ts` update that merges them.
- Shared components (`CountrySelect`, `BackButton`, `LocationSelect`, `DatePicker`, `LottieBlock`) before the screen component that composes them.
- Screen component before the route's `+page.ts`/`+page.svelte`.
- `+page.ts` and `+page.svelte` can be built in either order relative to each other but both depend on the screen component.

### Parallel Opportunities

- All Setup tasks marked `[P]` can run in parallel.
- All Foundational test tasks (T004-T009) can run in parallel; all Foundational implementation tasks marked `[P]` (T010-T016, T018-T022, T024-T025) can run in parallel once their corresponding tests exist.
- Once Foundational is complete, US1, US2, and US3 can be worked in parallel by different developers (each has its own translation files, its own screen component, and its own route folder).
- Within each story, all 7 per-language translation file tasks are `[P]` with each other.
- US4's tests (T067) can run in parallel with Polish tasks once US1-US3 are complete.

---

## Parallel Example: User Story 1

```bash
# Launch the test for User Story 1:
Task: "Component test (+ vitest-axe) for CountryOfPurchaseScreen in packages/triage-web/tests/component/CountryOfPurchaseScreen.test.ts"

# Launch all 7 per-language translation file tasks for User Story 1 together:
Task: "Add countryOfPurchase.ts translation domain file for en"
Task: "Add countryOfPurchase.ts translation domain file for fr"
Task: "Add countryOfPurchase.ts translation domain file for de"
Task: "Add countryOfPurchase.ts translation domain file for es"
Task: "Add countryOfPurchase.ts translation domain file for it"
Task: "Add countryOfPurchase.ts translation domain file for pt"
Task: "Add countryOfPurchase.ts translation domain file for ar"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories).
3. Complete Phase 3: User Story 1.
4. **STOP and VALIDATE**: `/form-scan/es` → Start → Country of Purchase screen works standalone (dead end at Trip Details is expected and acceptable for this checkpoint).
5. Deploy/demo if ready.

### Incremental Delivery

1. Setup + Foundational → foundation ready.
2. Add US1 → test independently → deploy/demo (MVP!).
3. Add US2 → test independently → deploy/demo (Country of Purchase → Trip Details now works).
4. Add US3 → test independently → deploy/demo (full core flow: Start → Instructions).
5. Add US4 → verify back-navigation and direct-URL-redirect behavior across the whole flow.
6. Polish → translation coverage, RTL/a11y sign-off, full quickstart run-through.

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together (this unblocks everything else).
2. Once Foundational is done:
   - Developer A: User Story 1 (Country of Purchase)
   - Developer B: User Story 2 (Trip Details) — seeds `flowStore` state directly in tests rather than waiting on US1's UI
   - Developer C: User Story 3 (Instructions) — seeds `flowStore` state directly in tests rather than waiting on US1/US2's UI
3. User Story 4 and Polish are picked up once US1-US3 have landed.

---

## Notes

- `[P]` tasks touch different files with no unmet dependencies.
- `[Story]` label maps each task to its user story for traceability.
- Every translation-key task must provide a non-empty value for all keys per contracts/translation-keys.md — verified by T070.
- Commit after each task or logical group.
- Stop at any checkpoint to validate a story independently before continuing.
