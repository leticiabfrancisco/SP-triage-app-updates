---

description: "Task list for Web Triage App — Phase 3 Infrastructure Integrations"
---

# Tasks: Web Triage App — Phase 3 Infrastructure Integrations

**Input**: Design documents from `/specs/012-web-triage-integrations/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included — the project constitution mandates strict TDD (write failing test first), and quickstart.md's validation steps assume the listed unit/component tests exist and pass before manual verification.

**Organization**: Tasks are grouped by user story (US1 = CMS content, US2 = geolocation, US3 = analytics) per spec.md's three independently-deliverable slices.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1/US2/US3)
- Paths are relative to `packages/triage-web/` unless stated otherwise

## Path Conventions

This is the existing SvelteKit package `packages/triage-web/` (no new package). New code lives under `src/lib/content/`, `src/lib/geolocation/`, `src/lib/analytics/`; new tests under `tests/unit/` and `tests/component/` (existing folders).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add the three new external dependencies and environment-variable scaffolding shared by all three integrations.

- [X] T001 Add `@keystatic/core`, `@vercel/functions`, `posthog-js` to `packages/triage-web/package.json` dependencies and run `pnpm install` at repo root
- [X] T002 [P] Create `packages/triage-web/.env.example` documenting `KEYSTATIC_GITHUB_REPO`, `KEYSTATIC_GITHUB_TOKEN`, `PUBLIC_POSTHOG_KEY`, `PUBLIC_POSTHOG_HOST` (contracts/keystatic-schema.md, contracts/analytics-events.md)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Per spec.md Assumptions, the three integrations (CMS content, geolocation, analytics) are explicitly independent and may be delivered in any order or in parallel — there are no shared blocking prerequisites beyond Phase 1 Setup. `isValidEU27()` (used by both US1's schema and US2's cascade) already exists in `src/lib/countries/eu27.ts` and needs no changes.

**Checkpoint**: No foundational tasks required — proceed directly to any user story after Phase 1.

---

## Phase 3: User Story 1 - Content Team Manages Locations & Instructions Without a Developer (Priority: P1) 🎯 MVP

**Goal**: Replace the Phase 2 hardcoded departure-location list and instructions placeholders with content read from Keystatic (Cloud, GitHub-backed) via the Reader API, cached with a sub-5-minute TTL, and falling back to static content on outage.

**Independent Test**: Edit a departure location or instructions block in the content admin, publish, and confirm — without any code change or redeploy — that the updated content appears on the Trip Details or Instructions screen for a new shopper session (quickstart.md Slice 1).

### Tests for User Story 1 ⚠️

> Write these tests FIRST; ensure they FAIL before implementation.

- [X] T003 [P] [US1] Unit test for generic get-or-fetch TTL cache + stale-value-on-error behavior in `tests/unit/contentCache.test.ts`
- [X] T004 [P] [US1] Unit test for `departureLocations.server.ts` (mocked reader; success mapping + outage → cached/static fallback path) in `tests/unit/departureLocations.server.test.ts`
- [X] T005 [P] [US1] Unit test for `customsApprovalSteps.server.ts` (mocked reader; per-location lookup + outage fallback path) in `tests/unit/customsApprovalSteps.server.test.ts`
- [X] T006 [P] [US1] Unit test for `routingOutcomeContent.server.ts` (mocked reader; both outcome entries + outage fallback path) in `tests/unit/routingOutcomeContent.server.test.ts`
- [X] T007 [P] [US1] Update `tests/component/TripDetailsScreen.test.ts` to cover the CMS-mapped `DepartureLocation` shape (`name` as plain string, `locationType`) in the dropdown
- [X] T008 [P] [US1] Update `tests/component/InstructionsScreen.test.ts` to cover CMS-sourced customs-approval carousel content and routing-outcome content (including the `digital-customs` "keep the form" + Shopper Portal link variant)

### Implementation for User Story 1

- [X] T009 [US1] Create `keystatic.config.ts` at `packages/triage-web` root defining the `departureLocations`, `customsApprovalSteps`, `routingOutcomeContent` collections per `contracts/keystatic-schema.md`
- [X] T010 [P] [US1] Create `src/lib/content/keystaticReader.ts` exporting `getContentReader()` (prod: `createGitHubReader`, dev: `createReader`) (depends on T009)
- [X] T011 [P] [US1] Create `src/lib/content/contentCache.ts` generic get-or-fetch cache helper (TTL under 5 minutes, per research.md Decision 3) — implement to satisfy T003
- [X] T012 [US1] Update `src/lib/trip/locations.ts`: change `DepartureLocation.name` from `Record<string,string>` to `string`, add `locationType` field, update `DEPARTURE_LOCATIONS` seed data — this becomes the FR-048 static fallback dataset
- [X] T013 [US1] Create `src/lib/content/departureLocations.server.ts` (reader `.all()` → map to `DepartureLocation` runtime shape → `contentCache` → fallback to `DEPARTURE_LOCATIONS`) — satisfies T004 (depends on T009, T010, T011, T012)
- [X] T014 [US1] Create `src/lib/content/customsApprovalSteps.server.ts` (reader `.all()` → lookup by `locationCode` → map to `CustomsApprovalStep[]` → `contentCache` → fallback) — satisfies T005 (depends on T009, T010, T011)
- [X] T015 [US1] Create `src/lib/content/routingOutcomeContent.server.ts` (reader `.all()` → map both outcome entries to `RoutingOutcomeContent` → `contentCache` → fallback) — satisfies T006 (depends on T009, T010, T011)
- [X] T016 [US1] Update `src/lib/components/LocationSelect.svelte` to render the new plain-string `name` (no per-language lookup) and use `locationType` for grouping/labeling if applicable
- [X] T017 [US1] Create `src/routes/form-scan/[country_code]/trip-details/+page.server.ts` with a `load()` calling `departureLocations.server.ts` (depends on T013)
- [X] T018 [US1] Create `src/routes/form-scan/[country_code]/instructions/+page.server.ts` with a `load()` calling `customsApprovalSteps.server.ts` (keyed by the shopper's selected `departureLocation`) and `routingOutcomeContent.server.ts` (keyed by the existing routing decision) (depends on T014, T015)
- [X] T019 [US1] Update `src/lib/components/InstructionsScreen.svelte` to render the CMS-sourced Customs Approval carousel (reusing existing `LottieBlock.svelte` for `animationPath`) and the Final Action content (heading/body, plus the Shopper Portal link + `shopperPortalUrl` for the `digital-customs` outcome) — satisfies T008 (depends on T018)
- [X] T020 [US1] Update `src/routes/form-scan/[country_code]/trip-details/+page.svelte` and `.../instructions/+page.svelte` to pass through the new `+page.server.ts` load data to their screen components — satisfies T007 (depends on T017, T019)

**Checkpoint**: Run `pnpm --filter triage-web test`, then perform quickstart.md Slice 1 manual verification (steps 2–6) — User Story 1 is fully functional and independently testable.

---

## Phase 4: User Story 2 - Shopper Gets an Accurate Departure Country Without Guessing (Priority: P2)

**Goal**: Pre-fill Trip Details' departure country using a 4-step cascade (session choice → server-side IP geolocation → browser geolocation → country-of-purchase), never blocking or erroring.

**Independent Test**: Simulate a request/browser from a specific EU country and confirm Trip Details pre-fills that country; deny/block location detection and confirm the Phase 2 fallback is used with no error (quickstart.md Slice 2).

### Tests for User Story 2 ⚠️

> Write these tests FIRST; ensure they FAIL before implementation.

- [X] T021 [P] [US2] Unit test for `resolveDepartureCountry()` pure resolver covering all 4 cascade steps and the EU-27-rejection edge case in `tests/unit/cascade.test.ts`
- [X] T022 [P] [US2] Unit test for `detectServerCountry()` (mocked `geolocation()` from `@vercel/functions`; EU-27 validation; error → `null`, never throws) in `tests/unit/serverGeolocation.server.test.ts`
- [X] T023 [P] [US2] Unit test for `detectDeviceCountry()` (mocked `navigator.geolocation` + reverse-geocode call; permission denial/timeout/network failure → `null`, never rejects) in `tests/unit/browserGeolocation.test.ts`
- [X] T024 [US2] Update `tests/component/TripDetailsScreen.test.ts` to cover the cascade-provided default and the "manual selection is never overwritten by a later-resolving async result" rule (FR-052)

### Implementation for User Story 2

- [X] T025 [P] [US2] Create `src/lib/geolocation/cascade.ts` exporting the pure `resolveDepartureCountry()` per `contracts/geolocation-cascade.md` — satisfies T021
- [X] T026 [P] [US2] Create `src/lib/geolocation/serverGeolocation.server.ts` exporting `detectServerCountry(request)` using `@vercel/functions`'s `geolocation()` + `isValidEU27` — satisfies T022
- [X] T027 [P] [US2] Create `src/lib/geolocation/browserGeolocation.ts` exporting `detectDeviceCountry(timeoutMs?)` (navigator.geolocation + client-side reverse-geocode + timeout, per research.md Decision 5) — satisfies T023
- [X] T028 [US2] Update `src/routes/form-scan/[country_code]/trip-details/+page.server.ts` `load()` to also call `detectServerCountry(event.request)` and return `serverDetectedCountry` alongside the US1 CMS locations data (depends on T017, T026)
- [X] T029 [US2] Update `src/lib/components/TripDetailsScreen.svelte` to call `detectDeviceCountry()` on mount (browser-guarded), then `resolveDepartureCountry()`, applying the result to `flowStore` only if `!departureCountryManuallySet` at resolve time — satisfies T024 (depends on T025, T027, T028)

**Checkpoint**: Run `pnpm --filter triage-web test`, then perform quickstart.md Slice 2 manual verification (steps 2–4) — User Stories 1 AND 2 both work independently.

---

## Phase 5: User Story 3 - Product Team Sees Where Shoppers Drop Off (Priority: P3)

**Goal**: Record anonymous, cookie-less PostHog funnel/drop-off events for the flow's major steps, never affecting shopper-facing behavior on failure.

**Independent Test**: Step through the flow (including an abandoned session) and confirm corresponding events appear with expected properties, without needing US1 or US2 in place (quickstart.md Slice 3).

### Tests for User Story 3 ⚠️

> Write these tests FIRST; ensure they FAIL before implementation.

- [X] T030 [P] [US3] Unit test for `track()` fail-safe wrapper — thrown/blocked SDK never propagates, SSR no-op, uninitialized-client no-op — in `tests/unit/track.test.ts`
- [X] T031 [P] [US3] Unit test for `lib/analytics/events.ts` payload builders confirming each of the 6 events matches `contracts/analytics-events.md`'s property table (no PII fields) in `tests/unit/events.test.ts`

### Implementation for User Story 3

- [X] T032 [P] [US3] Create `src/lib/analytics/posthogClient.ts` exporting `initAnalytics()` (browser-only via `$app/environment`, `persistence: 'memory'`, `autocapture: false`, `capture_pageview: false`, `disable_session_recording: true`, never calls `identify()`)
- [X] T033 [P] [US3] Create `src/lib/analytics/events.ts` with the `FlowEventName` union and payload builders for the 6 events in `contracts/analytics-events.md` — satisfies T031
- [X] T034 [US3] Create `src/lib/analytics/track.ts` exporting the fail-safe `track()` wrapper (only call site touching `posthog.capture`) — satisfies T030 (depends on T032)
- [X] T035 [US3] Call `initAnalytics()` once from `src/routes/+layout.svelte`
- [X] T036 [P] [US3] Add `track('welcome_viewed', { countryCode })` on mount in `src/lib/components/WelcomeScreen.svelte`
- [X] T037 [P] [US3] Add `track('language_selected', { lang })` to the language-change handler in `src/lib/components/LanguageSheet.svelte`
- [X] T038 [P] [US3] Add `track('country_of_purchase_selected', { countryCode })` to the continue handler in `src/lib/components/CountryOfPurchaseScreen.svelte`
- [X] T039 [US3] Add `track('trip_details_submitted', { departureCountry, departureCountrySource })` to the continue handler in `src/lib/components/TripDetailsScreen.svelte` (`departureCountrySource` defaults to `'country-of-purchase'` if US2's cascade result isn't available yet, so this story stays independently deliverable)
- [X] T040 [US3] Add `track('instructions_viewed', {})` and `track('routing_outcome_reached', { outcome })` on mount in `src/lib/components/InstructionsScreen.svelte`

**Checkpoint**: Run `pnpm --filter triage-web test`, then perform quickstart.md Slice 3 manual verification (steps 2–4) — all three user stories now work independently.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation spanning all three slices.

- [X] T041 [P] Run the existing `vitest-axe` component suite for `TripDetailsScreen` and `InstructionsScreen` and confirm zero violations (SC-023)
- [X] T041a [P] Verify English-fallback rendering for a CMS entry missing a non-English translation (heading/description) and confirm RTL (Arabic) layout of the new Customs Approval carousel and routing-outcome content (FR-057)
- [X] T042 Run full `quickstart.md` validation across all three slices (Prerequisites through the Accessibility regression check)
- [X] T043 Run `pnpm --filter triage-web lint` and confirm no new lint errors were introduced by this feature (pre-existing `.svelte` parsing failures are unrelated, per repo conventions)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Empty — no blocking prerequisites beyond Setup
- **User Stories (Phase 3, 4, 5)**: Each depends only on Phase 1 Setup; all three are independently deliverable in any order or in parallel per spec.md Assumptions
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on US2/US3
- **User Story 2 (P2)**: No dependency on US1/US3 for its own logic; T028 edits the same `+page.server.ts` file T017 creates (sequential, not parallel, if both stories are in flight simultaneously)
- **User Story 3 (P3)**: No hard dependency on US1/US2; T039's `departureCountrySource` property gracefully defaults if US2 hasn't shipped yet

### Parallel Opportunities

- T002 (env scaffolding) can run alongside T001
- All test tasks marked [P] within a story can run in parallel with each other (different files)
- T010/T011 (US1), T025/T026/T027 (US2), and T032/T033 (US3) are each parallelizable within their story
- Once Phase 1 completes, Phases 3, 4, and 5 can be worked on in parallel by different contributors, with the one noted exception (T017 vs T028 touching the same file)

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 3: User Story 1 (CMS content)
3. **STOP and VALIDATE**: Run tests + quickstart.md Slice 1 — content editors can manage locations/instructions without a redeploy
4. Deploy/demo if ready

### Incremental Delivery

1. Setup → User Story 1 → Test independently → Deploy/Demo (MVP!)
2. Add User Story 2 → Test independently → Deploy/Demo
3. Add User Story 3 → Test independently → Deploy/Demo
4. Each story adds value without breaking previous stories
