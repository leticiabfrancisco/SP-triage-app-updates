---

description: "Task list for Instructions Content Restructure"
---

# Tasks: Instructions Content Restructure

**Input**: Design documents from `/specs/014-instructions-content-restructure/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included — the constitution mandates strict Test-First Development and `plan.md`'s Constitution Check commits to a failing test before every behavior change in this feature.

**Organization**: Tasks are grouped by user story (P1/P2/P3 from `spec.md`) to enable independent implementation and testing of each story. All paths are relative to the repository root; commands are run from `packages/triage-web/` unless noted otherwise (per `quickstart.md`, call test binaries directly — `pnpm run <script>` is blocked in this package).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

Single existing package: `packages/triage-web/{src,tests,content,static,scripts}` — no new package, no `packages/api`/`packages/frontend` changes (per `plan.md`'s Project Structure / Structure Decision).

---

## Phase 1: Setup

**Purpose**: Confirm the environment is ready — this feature adds no new dependencies

- [X] T001 Confirm workspace is ready: `pnpm install` at repo root succeeds, and `packages/triage-web/.env` exists (copy from `packages/triage-web/.env.example` if missing) per `quickstart.md` Prerequisites — no new dependencies are required for this feature

---

## Phase 2: Foundational

**Purpose**: Blocking prerequisites shared by all user stories

**None required.** User Stories 1, 2, and 3 touch different Keystatic collections/components and are structured to be independently implementable (per `spec.md`'s per-story Independent Test criteria). User Story 3 has a *sequencing* dependency on User Stories 1 and 2 (see Dependencies section below), but that is enforced by task ordering, not by any shared foundational code.

**Checkpoint**: Proceed directly to User Story 1.

---

## Phase 3: User Story 1 - Simplified sequential instructions (no carousel) (Priority: P1) 🎯 MVP

**Goal**: Delete `CustomsApprovalCarousel`; render every customs-approval sub-step as its own numbered step (1..N) followed by the routing-outcome step (N+1), with no carousel controls; give the routing-outcome step the same optional animation/image fallback already used by customs-approval sub-steps (FR-001–FR-004).

**Independent Test**: Open Instructions for a location with 1 customs-approval sub-step and for one with 2, confirm correct numbering ("1"/"2" vs "1"/"2"/"3") and that no carousel/prev-next/step-indicator controls exist anywhere on the screen (per `spec.md` US1 Independent Test).

### Tests for User Story 1 ⚠️

> Write these tests FIRST, ensure they FAIL before implementation

- [X] T002 [P] [US1] Write failing tests in `packages/triage-web/tests/component/StepMedia.test.ts` for the animation → image → placeholder (+ optional reference-image overlay) fallback cascade of a new `StepMedia.svelte` component (does not exist yet)
- [X] T003 [P] [US1] Update `packages/triage-web/tests/component/InstructionsScreen.test.ts`: replace the existing "renders carousel controls and cycles between two steps" test with numbering assertions (1 sub-step → steps "1" then "2" for the outcome; 2 sub-steps → steps "1", "2", "3") and an assertion that no carousel/prev-next/step-indicator controls are rendered
- [X] T004 [P] [US1] Update `packages/triage-web/tests/unit/routingOutcomeContent.server.test.ts`: add assertions that `mapEntry` maps a raw entry's `animationPath`/`image` fields onto `RoutingOutcomeContent.animationPath`/`imageSrc` (undefined when absent)
- [X] T005 [US1] Update `packages/triage-web/tests/e2e/instructions.spec.ts`: remove the carousel Next/Previous/step-indicator assertions and add assertions that every numbered step (all sub-steps + outcome step) is visible without any interaction, for both a 1-sub-step and a 2-sub-step location

### Implementation for User Story 1

- [X] T006 [US1] Edit `packages/triage-web/keystatic.config.ts`: add `animationPath: fields.text(...)` and `image: fields.image({ directory: 'static/images/routing-outcome', publicPath: '/images/routing-outcome/' })` to the `routingOutcomeContent` schema (FR-004)
- [X] T007 [US1] Edit `packages/triage-web/src/lib/content/routingOutcomeContent.server.ts`: extend `RawEntry`/`RoutingOutcomeContent`/`mapEntry` with optional `animationPath?: string` / `imageSrc?: string`, mirroring the `?? undefined` pattern already used for `shopperPortalUrl`
- [X] T008 [P] [US1] Create `packages/triage-web/src/lib/components/StepMedia.svelte`: extract the animation → image → reference-image cascade (`isDotLottie` check, `LottieBlock`/`DotLottieBlock`/`StepImage`/`ReferenceImageViewer`/`PlaceholderBox` fallback) currently inlined in `CustomsApprovalCarousel.svelte`, with props `animationPath?`, `imageSrc?`, `referenceImageSrc?`, `referenceImageLabel?`
- [X] T009 [US1] Edit `packages/triage-web/src/lib/components/InstructionsScreen.svelte` (depends on T008): remove the `CustomsApprovalCarousel` usage; loop `customsApprovalSteps` rendering one `NumberedStep(i)` + `StepMedia` per sub-step (i = 1..N, FR-001/FR-003), then a final `NumberedStep(N+1)` for `routingOutcomeContent` (heading/body/`StepMedia`/shopper-portal link, FR-002/FR-004), with no non-numbered content between the last sub-step and the outcome step
- [X] T010 [US1] Delete `packages/triage-web/src/lib/components/CustomsApprovalCarousel.svelte` and `packages/triage-web/tests/component/CustomsApprovalCarousel.test.ts`
- [X] T011 [P] [US1] Remove the now-dead `instructions.carousel.next`/`instructions.carousel.previous`/`instructions.carousel.stepIndicator` translation keys (and their entries in the `TranslationKey` union in `en/instructions.ts`) from all 7 `packages/triage-web/src/lib/i18n/translations/{en,fr,de,es,it,pt,ar}/instructions.ts` files
- [X] T012 [P] [US1] Copy `specs/content/animations/default/1- Fill form.lottie` to `packages/triage-web/static/lottie/digital-customs-fill-form.lottie` and add `animationPath: /lottie/digital-customs-fill-form.lottie` to `packages/triage-web/content/routing-outcome-content/digital-customs.yaml` (research.md Decision 4)
- [X] T013 [P] [US1] Copy `specs/content/animations/default/3- Send form.lottie` to `packages/triage-web/static/lottie/send-to-planet-send-form.lottie` and add `animationPath: /lottie/send-to-planet-send-form.lottie` to `packages/triage-web/content/routing-outcome-content/send-to-planet.yaml` (research.md Decision 4)
- [X] T014 [US1] From `packages/triage-web/`, run `./node_modules/.bin/vitest run tests/component/StepMedia.test.ts tests/component/InstructionsScreen.test.ts tests/unit/routingOutcomeContent.server.test.ts` and confirm all pass

**Checkpoint**: User Story 1 is fully functional and independently testable per `quickstart.md`'s US1 section — every customs-approval sub-step plus the routing-outcome step render as one continuously numbered list with no carousel controls.

---

## Phase 4: User Story 2 - Departure locations grouped by country (Priority: P2)

**Goal**: Group `departureLocations` content by country (one YAML file per country) instead of one file per location, without breaking the existing `customsApprovalSteps.locationCode` link or changing any location's name/type/behavior (FR-005–FR-006).

**Independent Test**: After restructuring, all 12 existing Spain departure locations remain resolvable by the app (trip-details picker, customs-approval-steps linkage) while defined in one grouped content entry instead of 12 (per `spec.md` US2 Independent Test).

### Tests for User Story 2 ⚠️

> Write these tests FIRST, ensure they FAIL before implementation

- [X] T015 [US2] Update `packages/triage-web/tests/unit/departureLocations.server.test.ts`: replace the per-location fixture with a grouped-country fixture (e.g. `{ country: 'es', locations: [...] }`) and assert `fetchFromReader`/`getDepartureLocations` still flattens it into the same `DepartureLocation[]` shape every consumer expects

### Implementation for User Story 2

- [X] T016 [US2] Edit `packages/triage-web/keystatic.config.ts`: change the `departureLocations` collection to `slugField: 'country'` with `country: fields.slug({ name: { label: 'Country code (lowercase ISO, e.g. es, fr, de)' } })` and a new `locations: fields.array(fields.object({ code, name, locationType }))` field (per `contracts/keystatic-schema.md`); change `customsApprovalSteps.locationCode` from `fields.relationship({ collection: 'departureLocations' })` to `fields.text({ label: 'Departure location code (must match a location code in Departure Locations)' })`
- [X] T017 [US2] Edit `packages/triage-web/src/lib/content/departureLocations.server.ts`: change `fetchFromReader` to `.flatMap()` each country entry's `locations[]` into individual `DepartureLocation` objects (`code`, `countryCode: entry.country`, `locationType`, `name`), keeping `getDepartureLocations()`'s public signature and FR-048 fallback behavior unchanged
- [X] T018 [US2] Migrate the 12 existing per-location files under `packages/triage-web/content/departure-locations/*.yaml` into a single `packages/triage-web/content/departure-locations/es.yaml` (`country: es`, `locations: [...]` with all 12 existing `code`/`name`/`locationType` values unchanged); delete the 12 old per-location files
- [X] T019 [US2] From `packages/triage-web/`, run `./node_modules/.bin/vitest run tests/unit/departureLocations.server.test.ts tests/unit/customsApprovalSteps.server.test.ts` and confirm all pass (the latter is unchanged — verifies `locationCode` string-matching still works once it is a `fields.text` value); manually verify per `quickstart.md` US2 steps 3–4 that the Spain trip-details picker still lists all 12 locations and Madrid Terminal 4 → Instructions still resolves its customs-approval content

**Checkpoint**: User Stories 1 AND 2 both work independently — Spain's departure locations and customs-approval content are unchanged from a shopper's perspective (SC-005), now stored in one grouped file.

---

## Phase 5: User Story 3 - Complete departure-location and customs-approval content for all supported countries (Priority: P3)

**Goal**: Author complete `departureLocations` + `customsApprovalSteps` content (75 new locations across 11 countries) from the shared content library (`specs/content/`), reusing relevant images/animations, via a one-time content-generation script (FR-007–FR-011).

**Independent Test**: Pick a newly-added country/location during trip-details and confirm the Instructions screen renders complete, correctly-numbered steps with location-appropriate copy and imagery/animation (or the existing placeholder fallback where no asset exists), matching the pattern already proven for Spain (per `spec.md` US3 Independent Test).

### Tests for content-generation script logic ⚠️

> Write these tests FIRST, ensure they FAIL before implementation (constitution Principle II — TDD applies to this script's mapping/copying logic, not just its YAML output)

- [X] T020 [P] [US3] Write failing unit tests in `packages/triage-web/scripts/generate-content/mapAirport.test.mjs` for `mapAirport.mjs` (does not exist yet): assert a single-baggage-flow airport produces exactly one customs-approval sub-step sourced from `steps[1]`, and a `has_two_baggage_flows: true` airport produces a second sub-step sourced from the `alt_*` fields, per `contracts/content-generation-script.md` Mapping rules
- [X] T021 [P] [US3] Write failing unit tests in `packages/triage-web/scripts/generate-content/copyAssets.test.mjs` for `copyAssets.mjs` (does not exist yet): assert a referenced asset path is copied and its YAML field rewritten to the new public path, and that a shared/generic asset (e.g. `animations/default/*`) is copied once and reused — not duplicated — across multiple locations

### Content-generation script for User Story 3

- [X] T022 [P] [US3] Create `packages/triage-web/scripts/generate-content/readConcierge.mjs`: reads `specs/content/i18n/locales/{en,fr,de,es,it,pt}/concierge.json` and returns each non-Spain country's `airports[]` merged across locales (per `contracts/content-generation-script.md` Inputs / Country scope)
- [X] T023 [US3] Create `packages/triage-web/scripts/generate-content/mapAirport.mjs` (depends on T020, must pass it): maps one airport entry to a `departureLocations` location item (`code`/`name`/`locationType: 'airport'`) and a `customsApprovalSteps` entry built **only** from `steps[1]` (+ `alt_*` fields as a second sub-step when `has_two_baggage_flows` is `true`), per `contracts/content-generation-script.md` Mapping rules — omitting any language key with no source copy (FR-010 fallback handles it at render time)
- [X] T024 [US3] Create `packages/triage-web/scripts/generate-content/copyAssets.mjs` (depends on T021, must pass it): copies referenced `image`/`additional_image`/`animation`/`alt_*` asset paths from `specs/content/{images,airport-images,animations}` into `packages/triage-web/static/images/customs-approval/<locationCode>-customs/` or `static/lottie/`, de-duplicating already-copied generic/shared assets, and rewrites each mapped field to its new `/images/customs-approval/...` or `/lottie/...` public path
- [X] T025 [P] [US3] Create `packages/triage-web/scripts/generate-content/writeContent.mjs`: writes one `content/departure-locations/<isoCode>.yaml` per country and one `content/customs-approval-steps/<locationCode>-customs.yaml` per location, matching the shapes in `contracts/keystatic-schema.md`, idempotently (re-running with unchanged source data produces byte-identical output)
- [X] T026 [US3] Create `packages/triage-web/scripts/generate-content/index.mjs` (depends on T022–T025): orchestrates `readConcierge` → `mapAirport` (per country/airport, skipping `spain`) → `copyAssets` → `writeContent`; never touches `content/departure-locations/es.yaml`, `content/customs-approval-steps/*.yaml` (Spain), or `content/routing-outcome-content/*.yaml`

### Content authoring & verification for User Story 3

- [X] T027 [US3] From `packages/triage-web/`, run `node scripts/generate-content/index.mjs` to generate the 11 remaining countries' `departureLocations` YAML, ~75 `customsApprovalSteps` YAML files, and copy all referenced static assets
- [X] T028 [US3] Spot-check generated output against `contracts/content-generation-script.md`: confirm `packages/triage-web/content/departure-locations/at.yaml` contains Vienna, and `packages/triage-web/content/customs-approval-steps/vienna-customs.yaml` has 2 sub-steps (Austria's `has_two_baggage_flows: true`); confirm every generated `customsApprovalSteps.locationCode` resolves to a location in the matching country file (FR-006 validation); **and confirm no `code` value is repeated across any `departure-locations/*.yaml` file (FR-005 collection-wide uniqueness) — e.g. via `grep -h "^\s*- code:" content/departure-locations/*.yaml | sort | uniq -d` returning no output**
- [X] T029 [US3] Create a one-off validation script `packages/triage-web/scripts/generate-content/validateCompleteness.mjs` (or a Vitest test `tests/unit/generatedContentCompleteness.test.ts`) that loads every generated `departureLocations`/`customsApprovalSteps` entry and asserts, for each of the 7 supported application languages, that heading/description resolve to non-empty text via the existing English-fallback convention (FR-010/SC-003); run it and fix any location it flags
- [X] T030 [P] [US3] Add a Playwright smoke test (new `packages/triage-web/tests/e2e/instructions-new-countries.spec.ts` or an addition to `instructions.spec.ts`) that: (a) opens trip-details and asserts a newly-authored location (e.g. Vienna) is selectable in the location picker (FR-011); (b) for that same location, asserts 3 numbered steps render with no carousel controls; and (c) for a location with no dedicated animation, asserts the existing image/placeholder fallback renders (FR-009)
- [X] T031 [US3] From `packages/triage-web/`, run `./node_modules/.bin/vitest run` (full suite) and `./node_modules/.bin/playwright test` and confirm all pass

**Checkpoint**: All three user stories are independently functional — every departure location and customs-approval-steps entry in the shared content library (not just Spain) has complete, viewable Instructions-screen content (SC-003).

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final regression sweep across all three user stories

- [X] T032 [P] Update Playwright visual snapshot baselines in `packages/triage-web/tests/e2e/instructions.spec.ts-snapshots/` (mobile + desktop) to reflect the new no-carousel, continuously-numbered layout
- [X] T033 From `packages/triage-web/`, run the full regression sweep per `quickstart.md`: `./node_modules/.bin/vitest run`, `./node_modules/.bin/playwright test`, and `./node_modules/.bin/svelte-kit sync && ./node_modules/.bin/vite build`, confirming zero regressions (SC-005) and zero new build warnings

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately.
- **Foundational (Phase 2)**: Empty — does not block any user story.
- **User Story 1 (Phase 3)**: Can start after Setup. No dependency on User Story 2 or 3.
- **User Story 2 (Phase 4)**: Can start after Setup. No dependency on User Story 1 or 3. (Both US1 and US2 edit `keystatic.config.ts`, but in disjoint sections — `routingOutcomeContent` vs. `departureLocations`/`customsApprovalSteps.locationCode` — so if worked in parallel, merge the two sections of that one file rather than treating it as a conflict.)
- **User Story 3 (Phase 5)**: Depends on **User Story 2** (T016's grouped `departureLocations` schema must exist before the content-generation script can target it, and T016's `locationCode` → `fields.text` change must exist before 75 new `customsApprovalSteps` files with plain-string `locationCode` values are valid) and on **User Story 1** (T009's numbered-step, no-carousel rendering must exist for T030's Playwright smoke test to validate new-country content end-to-end, per `spec.md`'s stated US3 dependency). Do not start Phase 5 before Phases 3 and 4 are checkpointed.
- **Polish (Phase 6)**: Depends on all three user stories being complete.

### Within Each User Story

- Tests are written and confirmed failing before implementation (T002–T005 before T006+; T015 before T016+; T020 before T023, T021 before T024 — script mapping/copying logic; script modules T022–T025 before orchestration T026 before running it in T027).
- Schema/server changes before component changes (T006/T007 before T009; T016/T017 before T018).
- Implementation before the story's own verification run (T014; T019; T031).

### Parallel Opportunities

- Setup: only one task (T001), nothing to parallelize.
- User Story 1: T002, T003, T004 (independent test files) in parallel; T008 (new `StepMedia.svelte`) in parallel with T006/T007 (different files) but T009 must wait for T008; T011, T012, T013 in parallel with each other and with T006–T010 (disjoint files).
- User Story 2: T015 alone; T016 must precede T017/T018.
- User Story 3: T020, T021 (failing script-logic tests) in parallel; T022, T025 (script modules with no test dependency) in parallel with each other and with T020/T021; T023 must wait for T020, T024 must wait for T021; T030 in parallel with T028/T029 (different files).
- Across stories: User Story 1 and User Story 2 can be staffed in parallel (see note above on `keystatic.config.ts`); User Story 3 cannot start until both are checkpointed.

---

## Parallel Example: User Story 1

```bash
# Tests (after T001, before any US1 implementation):
Task: "Write failing tests in tests/component/StepMedia.test.ts for the animation->image->placeholder cascade"
Task: "Update tests/component/InstructionsScreen.test.ts numbering assertions, no carousel controls"
Task: "Update tests/unit/routingOutcomeContent.server.test.ts animationPath/imageSrc mapping assertions"

# Independent implementation files:
Task: "Create src/lib/components/StepMedia.svelte (extracted fallback cascade)"
Task: "Copy default Fill-form Lottie asset + wire digital-customs.yaml animationPath"
Task: "Copy default Send-form Lottie asset + wire send-to-planet.yaml animationPath"
```

## Parallel Example: User Story 3

```bash
# Failing tests first (before mapAirport.mjs / copyAssets.mjs are implemented):
Task: "Write failing unit tests in scripts/generate-content/mapAirport.test.mjs"
Task: "Write failing unit tests in scripts/generate-content/copyAssets.test.mjs"

# Independent content-generation script modules (readConcierge/writeContent have no test
# dependency; mapAirport/copyAssets wait for their respective failing tests above):
Task: "Create scripts/generate-content/readConcierge.mjs"
Task: "Create scripts/generate-content/mapAirport.mjs"
Task: "Create scripts/generate-content/copyAssets.mjs"
Task: "Create scripts/generate-content/writeContent.mjs"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001).
2. Skip Phase 2: Foundational (empty).
3. Complete Phase 3: User Story 1 (T002–T014).
4. **STOP and VALIDATE**: Run `quickstart.md`'s US1 section independently — no carousel, correct numbering for both 1- and 2-sub-step locations. This alone ships the core UX simplification (SC-001) for all 12 existing Spain locations.

### Incremental Delivery

1. Setup → User Story 1 → validate → deploy/demo (MVP: simplified numbered instructions for existing Spain content).
2. Add User Story 2 → validate → deploy/demo (content-authoring improvement; zero shopper-facing change, SC-005).
3. Add User Story 3 → validate → deploy/demo (broadest reach: complete content for all 11 remaining countries, SC-002/SC-003/SC-004).
4. Each story adds value without breaking the previous one — User Story 2's grouping is transparent to User Story 1's rendering, and User Story 3's content authoring only becomes possible once both are in place.

---

## Phase 7: Convergence

**Purpose**: Remediate user-reported gaps found after implementation, verified via manual Playwright QA against the running dev server (per `/speckit.converge`, 2026-07-21)

- [X] T034 Restyle the "Add refund details" routing-outcome CTA in `packages/triage-web/src/lib/components/InstructionsScreen.svelte` (`.shopper-portal-link` currently only sets font/color, rendering as a plain inline text link — confirmed via live accessibility snapshot showing `link "Add refund details"`, not `button`) as a button-styled call-to-action matching the Figma "Shopper portal EU - Handoff" file (`keKc1ANEdJPjyeAZI0B7oS`, Instructions node `18587:13609`/`18587:13938`) per FR-059/data-model.md's `shopperPortalUrl` intent (contradicts) — DONE: `.shopper-portal-link` restyled as a pill-shaped primary CTA (`--color-action` background, `--color-on-action` text, 24px radius, 44px min-height touch target, focus-visible outline), matching the existing `.btn-primary` visual language already used elsewhere in the app (`WelcomeScreen.svelte`/`CountryOfPurchaseScreen.svelte`). Semantics unchanged (still an `<a role="link">`, existing `getByRole('link', ...)` tests pass unmodified). Verified no regression: 198/198 Vitest + 6/6 Playwright (including the `de`/send-to-planet visual-regression snapshot, which never renders this link since `STATIC_ROUTING_OUTCOME_FALLBACK` has no `shopperPortalUrl`, so its baseline is unaffected).
- [X] T035 Investigate and fix the user-reported issue that the final routing-outcome numbered step (digital-customs "keep the form" / send-to-planet "mail the form") is not appearing on the Instructions screen in some observed scenario — code review and manual Playwright QA of `packages/triage-web/src/lib/components/InstructionsScreen.svelte`/`routingOutcomeContent.server.ts` did not reproduce a missing step for the direct digital-customs (`es`/`madrid-t1`) and send-to-planet (`at`/`vienna`, 2-substep) cases tested, so this requires reproducing against the actual reported scenario (e.g. real Keystatic Cloud content, a specific country/location, or a specific viewport) before landing a fix; add regression test coverage for whatever root cause is found per FR-002 (partial) — RE-INVESTIGATED (2026-07-21), still NOT reproduced: re-ran live Playwright QA against the real dev server for (a) the original digital-customs `es`/`madrid-t1` case (2 numbered steps render correctly), (b) an invalid/unmatched `location` query param combined with an uppercase `countryOfPurchase`/`departureCountry` footgun (still renders 2 numbered steps via the `STATIC_CUSTOMS_APPROVAL_FALLBACK`/`STATIC_ROUTING_OUTCOME_FALLBACK` paths — both `getCustomsApprovalSteps`/`getRoutingOutcomeContent` are structurally unable to return `undefined`/throw past their own try/catch, so the `customsApprovalSteps.length + 1` final `NumberedStep` is unconditionally rendered in every code path). No CSS (`overflow:hidden`/clipping) on `.instructions`/`.content` that could hide the step off-screen either. Conclusion: no reproducible code defect found in this environment after two independent investigation passes; most likely explanations are either (1) real-Keystatic-Cloud-content-specific (a malformed/missing CMS entry combination not representable by this repo's local static content or fallback), or (2) already resolved as a side effect of T034's styling fix — the previous plain-text `.shopper-portal-link` had no visual button chrome and sat directly under body copy with no size cues, which combined with a genuinely-missing-content report could make users mistake "no button" for "no final step" when the actual routing-outcome heading/body were empty strings from an incomplete CMS entry. No further code change made beyond T034; flagging for product/QA to reproduce with real Keystatic Cloud content and a specific country/location if it recurs.

## Phase 8: Convergence

- [X] T036 Add a regression test for navigating back from Instructions to Trip Details with a selected departure location, then fix `packages/triage-web/src/lib/components/TripDetailsScreen.svelte` / `packages/triage-web/src/lib/stores/flowStore.ts` so the mount-time departure-country defaulting/geolocation path does not clear a still-valid `departureLocation` when reapplying the same or derived country; verify the Trip Details screen returns with Departure Country and Departure Date populated and the Departure Location select still set, not showing the placeholder, per SC-005 (partial) — DONE: added a failing component regression in `packages/triage-web/tests/component/TripDetailsScreen.test.ts` for returning from Instructions with an automatic country default (`countryOfPurchase`/departure country `es`, `madrid-airport`, date persisted). Fixed `setDepartureCountry()` in `packages/triage-web/src/lib/stores/flowStore.ts` so it preserves `departureLocation` when the requested departure country matches the current one, while still clearing the location when the country changes. Verified with `./node_modules/.bin/vitest run tests/component/TripDetailsScreen.test.ts` (16/16 passing; existing jsdom/axe canvas warning remains non-fatal).
