# Tasks: Kiosk Shopper Flow

**Input**: Design documents from `/specs/008-kiosk-shopper-flow/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/presence-record.json ✓, quickstart.md ✓

**Tests**: Per the constitution (Principle II: Test-First), tests are **MANDATORY** and MUST be written before implementation. Tests MUST be confirmed failing before any implementation task begins.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[US#]**: Which user story this task belongs to
- Exact file paths included in every task description

---

## Phase 1: Setup

**Purpose**: Create the database migration and update environment variable documentation

- [X] T001 Create `packages/api/src/db/migrations/002_create_proof_of_presence.sql` with `proof_of_presence` table DDL, 4 indexes, and retention comment per `data-model.md`
- [X] T002 [P] Update `packages/frontend/.env.example` to add `INTERNAL_API_KEY`, `API_BASE_URL` (private), and `PUBLIC_PORTAL_URL` (public) entries with example values and comments

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: SvelteKit startup validation — must be in place before any kiosk page can be served

**⚠️ CRITICAL**: The hooks.server.ts startup check blocks the entire frontend if `PUBLIC_PORTAL_URL` is unset. Write and validate this before beginning US2 or US3.

### Tests for Foundational ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write this test, run it, confirm it FAILS, then implement T004.

- [X] T003 [P] Write `packages/frontend/tests/unit/hooks.server.test.ts` — assert that the handle hook throws when `PUBLIC_PORTAL_URL` is undefined in the environment

### Implementation for Foundational

- [X] T004 Create `packages/frontend/src/hooks.server.ts` — import `env` from `$env/dynamic/public`, throw `Error('PUBLIC_PORTAL_URL env var must be set')` at module load if `env.PUBLIC_PORTAL_URL` is falsy, export a passthrough `handle` function

**Checkpoint**: T003 passes. Server fails to start (throws) when `PUBLIC_PORTAL_URL` is missing from env.

---

## Phase 3: User Story 1 — Proof of Presence Recording (Priority: P1) 🎯 MVP

**Goal**: When a shopper scans a kiosk QR code, an anonymous proof of presence record is written to the database server-side, with a 500ms timeout — the shopper is never blocked or shown an error.

**Independent Test**: Submit a valid `kiosk-verification` JWT to `http://localhost:5173/?t={jwt}` and query `SELECT * FROM proof_of_presence` — one row must appear. Then make the API unavailable and confirm the shopper is still redirected to language selection.

### Tests for User Story 1 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write all three test files, confirm they FAIL (service and route don't exist; +page.server.ts has no presence logic), then begin T008.

- [X] T005 [P] [US1] Write `packages/api/tests/unit/presence.service.test.ts` — assert `recordPresence()` calls `pool.query()` with correct INSERT SQL and params; assert error propagates on pool failure
- [X] T006 [P] [US1] Write `packages/api/tests/integration/presence-record.integration.test.ts` — confirm migration `002_create_proof_of_presence.sql` is applied to the test DB before running (check existing test setup script or apply manually); assert POST /api/presence/record returns 201 with valid key, 401 without key, 401 with wrong key, 400 for each missing required field; assert successful call inserts exactly 1 DB row; assert two calls with same `qr_instance_id` insert 2 rows
- [X] T007 [P] [US1] Extend `packages/frontend/tests/unit/+page.server.test.ts` — assert `kiosk-verification` token triggers presence fetch; assert `form-scan` token does not; assert timeout (mocked >500ms delay) logs error and redirects normally; assert API error (mocked 500) logs error and redirects normally

### Implementation for User Story 1

- [X] T008 [US1] Create `packages/api/src/services/presence.service.ts` — export `recordPresence(data: ProofOfPresenceRecord): Promise<void>` using `pool.query()` INSERT into `proof_of_presence` with airport, kiosk_id, location, qr_instance_id columns; import `pool` from `'../db/db.js'`
- [X] T009 [US1] Create `packages/api/src/routes/presence/record.ts` — export default Fastify plugin registering `POST /api/presence/record` with `requireApiKey` preHandler from `'../../middleware/auth.js'`; validate body with TypeBox schema (airport, kiosk_id, location, qr_instance_id all required strings); call `recordPresence()`; return 201 `{ recorded: true }`
- [X] T010 [US1] Register `presenceRoute` in `packages/api/src/server.ts` — import and `app.register(presenceRoute)` alongside existing routes
- [X] T011 [US1] Modify `packages/frontend/src/routes/+page.server.ts` — add `recordProofOfPresence()` helper that fetches `${API_BASE_URL}/api/presence/record` with `x-api-key: INTERNAL_API_KEY` header (both from `$env/dynamic/private`, matching existing codebase convention for testability); in `load()` after `decodeToken`, add `Promise.race([recordProofOfPresence(payload), timeout(500)])` wrapped in try/catch for `kiosk-verification` process only; on success log `console.info({ component: 'proof-of-presence', outcome: 'recorded', airport, kiosk_id })`; on timeout log `console.warn({ component: 'proof-of-presence', outcome: 'timed_out' })`; on error log `console.error({ component: 'proof-of-presence', outcome: 'errored', err })`

**Checkpoint**: US1 fully testable. T005–T007 all pass. `SELECT count(*) FROM proof_of_presence` increments with each kiosk QR scan. Timeout and error paths log and do not block the shopper redirect.

---

## Phase 4: User Story 2 — Kiosk Next Steps Page (Priority: P2)

**Goal**: After selecting their language, a shopper with a `kiosk-verification` JWT sees the Kiosk Next Steps page: Planet logo, checkmark icon, "You're all set" heading, body text, and a portal button — all in the selected language.

**Independent Test**: Navigate to `http://localhost:5173/en/kiosk-verification?t={jwt}` and confirm the page renders with all 5 required elements visible. Repeat for `fr` and verify French translations appear.

### Tests for User Story 2 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write both test files, confirm they FAIL (component doesn't exist; i18n keys absent), then begin T014.

- [X] T012 [P] [US2] Write `packages/frontend/tests/unit/KioskNextSteps.test.ts` — assert `img[alt="Planet"]` is present in the DOM (Planet logo via `/favicon.svg`); assert checkmark SVG present; assert `"You're all set"` heading rendered for `lang=en`; assert body text rendered for `lang=en`; assert `<a>` element present with `aria-label` attribute; assert link has no `target="_blank"`; assert page renders in French when `lang=fr`
- [X] T013 [P] [US2] Extend `packages/frontend/tests/unit/messages.test.ts` — assert `t('en', 'kiosk.success.heading')` returns `"You're all set"`; assert `t('en', 'kiosk.success.body')` returns the full body string; assert `t('en', 'kiosk.success.cta')` returns `"Open Shopper Portal"`; assert all 3 keys are non-empty for all 10 language codes (`en`, `ar`, `zh-Hans`, `zh-Hant`, `ko`, `pt`, `es`, `hi`, `fr`, `ja`)

### Implementation for User Story 2

- [X] T014 [P] [US2] Add `'kiosk.success.heading' | 'kiosk.success.body' | 'kiosk.success.cta'` to `MessageKey` union in `packages/frontend/src/lib/i18n/messages.ts`; add English values; add placeholder entries for all 9 non-English languages using existing `placeholder(en)` pattern with `// TODO: professional translation` comment
- [X] T015 [US2] Create `packages/frontend/src/lib/components/KioskNextSteps.svelte` — props: `lang: string`, `portalUrl: string`; render a `<section class="next-steps">` containing: `<img src="/favicon.svg" alt="Planet" width="56" height="56" />` logo (matches `ScanInstructions`), checkmark SVG circle+polyline (`aria-hidden="true"`), `<h1>` with `t(lang, 'kiosk.success.heading')`, `<p>` with `t(lang, 'kiosk.success.body')`, `<a href={portalUrl} class="cta" aria-label={t(lang, 'kiosk.success.cta')}>` link button; CSS uses only tokens from `tokens.css`: `--color-primary` (button bg), `--color-surface` (button text), `--color-text` (headings, focus ring), `--color-background` (page bg), `--color-border` (dividers if any), `--font-family`, `--font-size-base`/`--font-size-2xl`/`--font-size-3xl`, `--space-4`/`--space-6`/`--space-8`, `--radius-md`; layout mirrors `ScanInstructions`: `max-width: 420px`, `margin: 0 auto`, `padding: var(--space-8) var(--space-6)`, flex column centered; button style matches `.start-btn` in `ScanInstructions`: `width: 100%`, `padding: var(--space-4) var(--space-8)`, `background: var(--color-primary)`, `color: var(--color-surface)`, `border: none`, `border-radius: var(--radius-md)`, `font-weight: 600`; focus-visible: `outline: 2px solid var(--color-text); outline-offset: 2px` (matches `LanguageButton`); no custom colour values — tokens only
- [X] T016 [US2] Add `kiosk-verification` branch to `packages/frontend/src/routes/[lang]/[process]/+page.svelte` — import `KioskNextSteps` from `$lib/components/KioskNextSteps.svelte`; add `{:else if data.payload.process === 'kiosk-verification'}` block rendering `<KioskNextSteps lang={data.language.code} portalUrl={'#'} />`; existing `form-scan` block unchanged

**Checkpoint**: US2 fully testable. T012–T013 all pass. Navigating to `/{lang}/kiosk-verification?t={jwt}` renders the next steps page in the correct language with all 5 required elements.

---

## Phase 5: User Story 3 — Portal Link with UTM Parameters (Priority: P3)

**Goal**: The portal button on the Kiosk Next Steps page opens the Planet shopper portal with `utm_source=kiosk`, `utm_medium=qr`, `utm_campaign=airport`, `utm_content={airport}-{kiosk_id}` derived from the JWT payload.

**Independent Test**: Inspect the portal button `href` in `/{lang}/kiosk-verification?t={jwt-with-LHR-K-007}` and confirm the full URL is `https://portal.planet.com?utm_source=kiosk&utm_medium=qr&utm_campaign=airport&utm_content=LHR-K-007`.

### Tests for User Story 3 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Extend the test file, confirm the new assertions FAIL (portalUrl is `'#'`), then implement T018–T019.

- [X] T017 [P] [US3] Extend `packages/frontend/tests/unit/KioskNextSteps.test.ts` with UTM assertions — given `portalUrl` built from `airport=LHR` and `kiosk_id=K-007`: assert `href` contains `utm_source=kiosk`; assert `href` contains `utm_medium=qr`; assert `href` contains `utm_campaign=airport`; assert `href` contains `utm_content=LHR-K-007`

### Implementation for User Story 3

- [X] T018 [US3] Add `buildPortalUrl(airport: string, kioskId: string): string` function to `packages/frontend/src/routes/[lang]/[process]/+page.svelte` — reads `PUBLIC_PORTAL_URL` from `env.PUBLIC_PORTAL_URL`; constructs URL using `URLSearchParams` with `utm_source=kiosk`, `utm_medium=qr`, `utm_campaign=airport`, `utm_content=${airport}-${kioskId}`; returns `${base}?${params.toString()}`
- [X] T019 [US3] Replace `portalUrl={'#'}` stub in `packages/frontend/src/routes/[lang]/[process]/+page.svelte` with `portalUrl={buildPortalUrl(data.payload.airport, data.payload.kiosk_id)}`

**Checkpoint**: US3 fully testable. T017 passes. Portal button href contains all 4 UTM parameters with correct values derived from JWT payload.

---

## Final Phase: Polish & Cross-Cutting Concerns

- [X] T020 [P] Manually verify WCAG 2.1 AA compliance on `packages/frontend/src/lib/components/KioskNextSteps.svelte` — confirm tab order reaches CTA button, focus-visible outline visible, checkmark marked `aria-hidden="true"`, `aria-label` on CTA describes the action, no keyboard trap
- [X] T022 [P] Add automated WCAG 2.1 AA axe-core assertion to `packages/frontend/tests/unit/KioskNextSteps.test.ts` — install `vitest-axe` (or `@axe-core/svelte`) if not already present; run `axe(container)` after rendering `KioskNextSteps`; assert zero violations; this satisfies SC-006 with a reproducible automated check
- [X] T021 Run full test suite (`pnpm test`) from repo root — confirm all new tests pass and all pre-existing tests continue to pass with zero regressions

---

## Dependencies

```
T001 ──────────────────────────────► T008 (migration must exist for integration tests)
T002 ─► T003 ─► T004                 (env setup → hook file → hook test)
T005 ┐                               (parallel, all must fail before T008)
T006 ┤ ──────────────────────────► T008 ─► T009 ─► T010 ─► T011
T007 ┘
T012 ┐                               (parallel, must fail before T014/T015)
T013 ┤
T014 ┘ ──────────────────────────► T015 ─► T016
T017 ──────────────────────────────► T018 ─► T019
T019 ──────────────────────────────► T020, T021
```

## Parallel Execution Examples

### US1 (API work) — split across two implementers:
- **Implementer A**: T005, T008, T009, T010
- **Implementer B**: T006, T007, T011

### US2 — split across two implementers:
- **Implementer A**: T012, T015
- **Implementer B**: T013, T014, T016

### US3 — single implementer (small phase):
- T017 → T018 → T019 (sequential, fast)

## Implementation Strategy

**Suggested MVP scope**: Phase 1 + Phase 2 + Phase 3 (T001–T011)
- Delivers proof of presence recording end-to-end
- Independently deployable and testable
- US2 and US3 (the visible shopper UX) can follow as a second increment

**Suggested increment 2**: Phase 4 + Phase 5 (T012–T019)
- Completes the visible shopper experience
- Requires MVP (US1) to be deployed first so kiosk-verification JWTs are already validated

**Implementation order within each story**: Tests → Models/Entities → Services → Routes → Integration
