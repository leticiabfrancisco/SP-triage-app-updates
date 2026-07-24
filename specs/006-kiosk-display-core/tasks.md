# Tasks: Kiosk Display Core

**Input**: Design documents from `specs/006-kiosk-display-core/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/ ✓, quickstart.md ✓

**Tests**: Per the constitution (Principle II: Test-First), tests are **MANDATORY** and MUST be written before implementation. Tests MUST be confirmed failing before any implementation task begins.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (`[US1]`–`[US5]`)
- Exact file paths included in all descriptions

---

## Phase 1: Setup

**Purpose**: Add the one new npm dependency required before any frontend work begins.

- [X] T001 Add `qrcode` production dependency and `@types/qrcode` dev dependency to `packages/frontend/package.json` and install via `pnpm install`

---

## Phase 2: Foundational — Kiosk Token API

**Purpose**: `GET /api/kiosk/token` must be stable before any QR display work begins. US4 (Kiosk Token Endpoint, P4) is placed here as it is a blocking prerequisite for US1.

**⚠️ CRITICAL**: No user story implementation can begin until this phase is complete.

### Tests — WRITE FIRST, CONFIRM FAILING

- [X] T002 [P] Create TypeBox query and response schemas in `packages/api/src/schemas/kiosk-token.schema.ts` — `KioskTokenQuerySchema` (airport, location, kiosk_id as non-empty strings) and `KioskTokenResponseSchema` (url: string, expiresIn: integer)
- [X] T003 [P] Write failing integration tests in `packages/api/tests/integration/kiosk-token.test.ts` — cover: `GET /api/kiosk/token?airport=LHR&location=T5&kiosk_id=K-007` returns 200 with `url` containing `/en/kiosk-verification?t=` and `expiresIn: 20`; missing `airport` returns 400; empty `kiosk_id=` returns 400; two rapid calls return different `qr_instance_id` values in the decoded JWT

### Implementation

- [X] T004 Implement `packages/api/src/routes/kiosk/token.ts` — GET handler: validate all three query params are present and non-empty (return 400 otherwise); build `KioskPayload` with `process: 'kiosk-verification'`, `ref: kiosk_id`, `airport`, `location`, `kiosk_id`, `qr_instance_id: crypto.randomUUID()`, `exp: now + (KIOSK_ROTATION_SECONDS ?? 20)`; sign with `jwt.service.signToken`; return `{ url: \`${SHOPPER_BASE_URL}/en/kiosk-verification?t=${token}\`, expiresIn: KIOSK_ROTATION_SECONDS ?? 20 }`; apply rate limit of 60 req/min
- [X] T005 Register `kioskTokenRoute` with prefix `/api` in `packages/api/src/server.ts` and confirm all API tests pass: `pnpm -F api test`

**Checkpoint**: `GET /api/kiosk/token` returns valid responses — QR display implementation can now begin.

---

## Phase 3: User Story 1 — QR Code Display and Rotation (Priority: P1) 🎯 MVP

**Goal**: A kiosk display that fetches tokens, generates QR codes sized to `min(60vh, 60vw)`, shows a countdown timer, fades out/in on rotation, and shows "Starting up…" with auto-retry on any failure.

**Independent Test**: Render `KioskDisplay` in a test with mocked fetch — confirm QR img appears on success, "Starting up…" shown on failure, countdown prop renders. Browser-level test (`/kiosk?airport=LHR&location=Terminal5&kiosk_id=K-007`) requires Phase 4 (US2) to be complete.

### Tests for US1 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

- [X] T006 [P] Write failing unit tests in `packages/frontend/tests/unit/KioskDisplay.test.ts` — cover: shows "Starting up…" when fetch returns non-200; shows "Starting up…" when QR generation throws; renders `<img>` with `src` when fetch succeeds; renders countdown text; retries after 5 s on error; cleans up timers on destroy

### Implementation for US1

- [X] T007 [P] Create `packages/frontend/src/lib/components/KioskQrCode.svelte` — accepts `src: string | null` prop and `fading: boolean` prop; renders `<img>` when src is set, nothing when null; applies CSS `opacity` transition (400 ms ease) driven by `fading` prop; no timers or business logic
- [X] T008 Create `packages/frontend/src/lib/components/KioskDisplay.svelte` — accepts `airport`, `location`, `kiosk_id` as string props; on mount fetches `GET /api/kiosk/token?airport=...&location=...&kiosk_id=...`; on success calls `QRCode.toDataURL(url, { margin: 2, color: { dark: '#000000', light: '#FFFFFF' }, width: 480 })`; sets `qrSrc` and starts countdown `setInterval` decrementing every second; on zero triggers fade-out (400 ms), fetches new token, generates new QR, fades in; on any failure sets error state and retries via `setTimeout` every 5 s; cleans up all timers in `onDestroy`; uses `KioskQrCode` for rendering; sets CSS `width: min(60vh, 60vw)` on the rendered QR image for display sizing (FR-008)
- [X] T009 Create `packages/frontend/src/routes/kiosk/+page.svelte` — imports `KioskDisplay`; passes `data.config.airport`, `data.config.location`, `data.config.kiosk_id` as props; renders Planet logo `<img src="/planet-logo.svg" alt="Planet">` (asset confirmed by T019 — run T019 before this task); omits connectivity dot (fully implemented in T020)

**Checkpoint**: `KioskDisplay` component tests pass. Browser display works after Phase 4 completes.

---

## Phase 4: User Story 2 — Kiosk Parameter Validation (Priority: P2)

**Goal**: Server-side redirect to `/error` when any URL parameter is missing or empty. No content is ever rendered for a misconfigured kiosk.

**Independent Test**: Navigate to `/kiosk` without query parameters — browser lands on `/error`. Navigate with all three params — kiosk displays.

### Tests for US2 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

- [X] T010 [P] Write failing unit tests in `packages/frontend/tests/unit/kioskPage.server.test.ts` — cover: missing `airport` → redirect to `/error`; missing `location` → redirect to `/error`; empty `kiosk_id=` → redirect to `/error`; all three present and non-empty → returns `{ config: { airport, location, kiosk_id } }`

### Implementation for US2

- [X] T011 Create `packages/frontend/src/routes/kiosk/+page.server.ts` — reads `airport`, `location`, `kiosk_id` from `url.searchParams`; if any is missing or empty string calls `throw redirect(302, '/error')`; returns `{ config: { airport, location, kiosk_id } }` as `PageData`

**Checkpoint**: Full browser-level independent test passes — `/kiosk` without params redirects; with params shows QR display.

---

## Phase 5: User Story 3 — Rotating Language Subtitle (Priority: P3)

**Goal**: A subtitle "Scan to start your tax refund" cycling through all 10 languages every 3 seconds with 300 ms fade transitions, running independently of QR rotation. Arabic right-aligned.

**Independent Test**: Render `KioskSubtitle` in isolation; advance fake timers by 3 s; assert subtitle text changes; assert Arabic entry renders with `dir="rtl"`.

### Tests for US3 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

- [X] T012 [P] Write failing unit tests in `packages/frontend/tests/unit/kioskLanguages.test.ts` — cover: array has exactly 10 entries; `ar` entry has `dir: 'rtl'`; all other entries have `dir: 'ltr'`; all entries have a non-empty `text` string; order matches `LANGUAGES` array (`en` first, `ja` last)
- [X] T013 [P] Write failing unit tests in `packages/frontend/tests/unit/KioskSubtitle.test.ts` — cover: renders first language subtitle text on mount; advances to next language after 3 s (fake timers); renders `dir="rtl"` attribute when Arabic entry is active; cleans up interval on destroy

### Implementation for US3

- [X] T014 [P] Create `packages/frontend/src/lib/kiosk/kioskLanguages.ts` — export `KioskLanguageEntry` interface (`code`, `label`, `dir`, `text`); export `KIOSK_LANGUAGES` array of 10 entries in `LANGUAGES` order with placeholder translations of "Scan to start your tax refund" for each language (see research.md Decision 8 for placeholder strings)
- [X] T015 Create `packages/frontend/src/lib/components/KioskSubtitle.svelte` — imports `KIOSK_LANGUAGES`; initialises `index = 0`; every 3 s: sets `fading = true` (triggers 300 ms CSS fade-out), after 300 ms advances index with wrap-around and sets `fading = false` (triggers 300 ms fade-in); renders current entry's `text` in a `<p>` with `dir={entry.dir}`; cleans up `setInterval` in `onDestroy`
- [X] T016 Add `<KioskSubtitle />` import and render below countdown section in `packages/frontend/src/routes/kiosk/+page.svelte`

**Checkpoint**: Subtitle rotates through all 10 languages with fades, Arabic right-aligned, independent of QR timer.

---

## Phase 6: User Story 5 — Kiosk Layout Suppression (Priority: P5)

**Goal**: Cookie consent banner and GDPR footer absent on the kiosk route; present and unaffected on all other routes.

**Independent Test**: Load `/kiosk` — neither `CookieConsent` nor `GdprFooter` in rendered DOM. Load `/` — both present.

### Tests for US5 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

- [X] T023 Write failing unit tests in `packages/frontend/tests/unit/layoutServer.test.ts` — cover: `load` with pathname `/kiosk` returns `isKiosk: true`; `load` with pathname `/` returns `isKiosk: false`; `load` with pathname `/en/form-scan` returns `isKiosk: false`; existing `token` field is still present in all return values

### Implementation for US5

- [X] T017 [P] Update `packages/frontend/src/routes/+layout.server.ts` — add `isKiosk: url.pathname.startsWith('/kiosk')` to the object returned by the `load` function (alongside the existing `token` field)
- [X] T018 Update `packages/frontend/src/routes/+layout.svelte` — wrap the `<CookieConsent />` invocation in `{#if !data.isKiosk}` and wrap the `<GdprFooter />` invocation in `{#if !data.isKiosk}`

**Checkpoint**: Cookie banner and GDPR footer suppressed on `/kiosk`; all other routes unaffected.

---

## Phase 7: Polish & Cross-Cutting Concerns

### Tests for FR-018 and FR-019 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

- [X] T024 [P] Add assertions to `packages/frontend/tests/unit/KioskDisplay.test.ts` (or a dedicated `kioskPage.test.ts`) — confirm Planet logo `<img src="/planet-logo.svg">` is present in the rendered kiosk page output; confirm connectivity indicator element (e.g., `.connectivity-dot`) is present in the DOM

### Implementation

- [X] T019 [P] Confirm Planet logo asset is present at `packages/frontend/static/planet-logo.svg`; if absent, add a placeholder SVG so T009’s `<img src="/planet-logo.svg">` reference resolves — **run before T009**
- [X] T020 [P] Add connectivity dot element to `packages/frontend/src/routes/kiosk/+page.svelte`; add `onMount` listeners for `window` `online`/`offline` events to reactively update its colour (`green` online, `red` offline); remove listeners in `onDestroy`
- [X] T021 Run full test suite `pnpm -F api test` then `pnpm -F frontend test` — confirm all tests pass and no pre-existing tests regress
- [X] T022 Manual verification against quickstart.md checklist — confirm QR rotation, countdown, subtitle cycle, Arabic RTL, layout suppression, Planet logo, and connectivity dot all behave correctly in browser

---

## Dependencies

```
T001 → (unblocks all frontend work)
T002 ─┐
T003 ─┤→ T004 → T005
      └─ (parallel)

T019 ──────────────────────────────────────────→ T009  (logo asset must exist before T009 renders it)

T005 → T006 ─┐
T007 ────────┤→ T008 → T009 → T016
             └─ (parallel with T006)

T009 → T010 → T011

T012 ─┐
T013 ─┤→ T014 → T015 → T016
      └─ (parallel)

T023 → T017 → T018  (test before implementation — US5)

T024 → T019, T020   (test before implementation — FR-018/FR-019)

T001..T023, T024 → T019, T020 → T021 → T022
```

## Parallel Execution by Phase

**Phase 2**: T002 ∥ T003 → T004 → T005
**Phase 3**: T006 ∥ T007 → T008 → T009
**Phase 5**: T012 ∥ T013 → T014 ∥ T015 → T016
**Phase 6**: T023 → T017 ∥ T018
**Phase 7**: T024 → T019 ∥ T020 → T021 → T022

## Implementation Strategy

**MVP scope** (minimum to demonstrate value): Phases 1 + 2 + 3 + 4

After Phase 4 the kiosk is fully functional: it validates configuration, fetches tokens, displays a rotating QR code, and shows error/retry states. Phases 5–7 add the multilingual subtitle, layout suppression, logo, and connectivity dot.

**Delivery order**: Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7
