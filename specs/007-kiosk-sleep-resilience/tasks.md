---
description: "Task list for 007-kiosk-sleep-resilience"
---

# Tasks: Kiosk Sleep Mode & Resilience

**Input**: Design documents from `specs/007-kiosk-sleep-resilience/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, quickstart.md ✓

**Tests**: Per the constitution (Principle II: Test-First), tests are **MANDATORY** and MUST be
written before implementation. Every test MUST be confirmed failing (Red) before the corresponding
implementation task begins.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths included in all task descriptions

---

## Phase 1: Setup

**Purpose**: Create the shared config module and document env vars. All subsequent phases depend
on `kioskConfig.ts`.

- [X] T001 Write `packages/frontend/tests/unit/kioskConfig.test.ts` — assert: `KIOSK_SLEEP_TIMEOUT_MS` = 600 000 when env unset; `KIOSK_SLEEP_TIMEOUT_MS` = 0 when `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=0`; NaN input falls back to 600 000; `KIOSK_FIXED_QR` = false when unset; `KIOSK_FIXED_QR` = true when `PUBLIC_KIOSK_FIXED_QR=true`; `INDICATOR_MODE` = `'permanent'` by default; `INDICATOR_MODE` = `'touch'` when env set to `'touch'`
- [X] T002 Create `packages/frontend/src/lib/kiosk/kioskConfig.ts` — export `QR_ROTATION_SECONDS=20`, `SUBTITLE_ROTATION_MS=3000`, `QR_FADE_MS=400`, `SUBTITLE_FADE_MS=300`, `OFFLINE_RETRY_MS=5000`, `SLEEP_FADE_MS=800`, `INDICATOR_REVEAL_MS=3000`; `KIOSK_SLEEP_TIMEOUT_MS` from `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS` (0 = disabled, NaN → 600 000); `KIOSK_FIXED_QR` from `PUBLIC_KIOSK_FIXED_QR`; `INDICATOR_MODE: 'permanent' | 'touch'` from `PUBLIC_KIOSK_INDICATOR_MODE`
- [X] T003 [P] Update `packages/frontend/.env.example` — add `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=600`, `PUBLIC_KIOSK_FIXED_QR=false  # FOR TESTING ONLY`, `PUBLIC_KIOSK_INDICATOR_MODE=permanent`

**Checkpoint**: `kioskConfig.ts` exists and all `kioskConfig.test.ts` tests pass (Green). `.env.example` documents all new env vars.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Extend language data with `touchToStart` translations and refactor `KioskDisplay`
to its new prop interface. Both changes are required before any user story can be implemented.

⚠️ **CRITICAL**: No user story work begins until this phase is complete.

- [X] T004 [P] Update `packages/frontend/tests/unit/kioskLanguages.test.ts` — add assertions: all 10 `KIOSK_LANGUAGES` entries have a non-empty `touchToStart` string; Arabic entry (`code: 'ar'`) has `dir: 'rtl'` and non-empty `touchToStart`
- [X] T005 [P] Update `packages/frontend/tests/unit/KioskDisplay.test.ts` — remove old `airport`/`location`/`kiosk_id` prop and fetch-logic tests; add tests for: accepts `qrUrl`, `isOnline`, `isPaused`, `onRotate` props; renders `<img>` with `src` equal to `qrUrl`; countdown decrements from `QR_ROTATION_SECONDS`; tick is skipped when `isPaused=true`; `onRotate` is called when countdown reaches zero; renders updated `qrUrl` returned by `onRotate`
- [X] T006 Add `touchToStart: string` to `KioskLanguageEntry` interface and supply all 10 translations in `packages/frontend/src/lib/kiosk/kioskLanguages.ts` (translations listed in `research.md` Decision 1)
- [X] T007 Refactor `packages/frontend/src/lib/components/KioskDisplay.svelte` — replace `airport`/`location`/`kiosk_id` props with `qrUrl: string`, `isOnline: boolean`, `isPaused: boolean`, `onRotate: () => Promise<string>`; initialise `countdown = QR_ROTATION_SECONDS`; `setInterval` tick skips when `isPaused || document.visibilityState === 'hidden'`; on `countdown <= 0` call `onRotate()`, await result, update `qrUrl`, reset `countdown`; remove all `fetch`, `retryTimeout`, and error-state logic

**Checkpoint**: `kioskLanguages.test.ts` and `KioskDisplay.test.ts` all pass (Green). `KioskDisplay` no longer owns token fetching.

---

## Phase 3: User Story 1 — Sleep Mode Lifecycle (Priority: P1) 🎯 MVP

**Goal**: The kiosk page shell owns all token fetch logic, caching, inactivity timer, and
state machine (loading → active ↔ sleeping). Tab visibility pause/resume is also handled here.

**Independent Test**: Navigate to `/kiosk?airport=LHR&location=Terminal5&kiosk_id=K-007`, set
`PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=5`, wait 5 seconds — sleep screen appears. Touch the screen —
QR reappears within 1 second. Block the API — QR stays displayed with cached token.

### Tests for User Story 1 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write all tests below, run them, confirm they FAIL,
> then begin T009.

- [X] T008 [US1] Write `packages/frontend/tests/unit/kioskPage.svelte.test.ts` — cover: shows "Starting up…" when initial fetch fails and `cachedUrl` is empty; shows `KioskDisplay` after successful fetch; `cachedUrl` is populated after each successful fetch; `handleRotation` returns `cachedUrl` when fetch fails and cache exists; sleep timer fires after `KIOSK_SLEEP_TIMEOUT_MS` → `kioskState = 'sleeping'` (SC-001: advance fake timers by exactly `KIOSK_SLEEP_TIMEOUT_MS` — state MUST be `'sleeping'`; advance by `KIOSK_SLEEP_TIMEOUT_MS - 1` — state MUST still be `'active'`); touch event resets timer (state stays `'active'`); `handleWake` sets state to `'active'` and fetches fresh token; after `handleWake`, `qrUrl` MUST be updated before fake timers advance 1 000 ms (SC-002); `handleWake` falls back to `cachedUrl` when fetch fails; `visibilitychange:hidden` → `isPaused = true`; `visibilitychange:visible` → `isPaused = false` + `handleWake` called; `KIOSK_FIXED_QR=true` → `handleRotation` returns existing `qrUrl` without calling `fetchToken`; `fetchToken` deduplicated when called concurrently; `visibilitychange` listener removed on destroy; sleep timer cleared on destroy; retry timer cleared on destroy; `KIOSK_SLEEP_TIMEOUT_MS=0` → timer never fires

### Implementation for User Story 1

- [X] T009 [US1] Rewrite `packages/frontend/src/routes/kiosk/+page.svelte` — complete state machine shell: `kioskState: 'loading' | 'active' | 'sleeping'`; `qrUrl`, `isOnline`, `cachedUrl`, `isPaused` reactive variables; `fetchInFlight: Promise<string|null>|null` dedup guard; `fetchToken()` inner function sets `isOnline` true/false; `initialise()` with `OFFLINE_RETRY_MS` retry when no cache; `handleRotation()` with `// FOR TESTING ONLY` `KIOSK_FIXED_QR` bypass; `resetSleepTimer()` with `KIOSK_SLEEP_TIMEOUT_MS === 0` no-op guard; `handleWake()` sets `kioskState='active'`, `isPaused=false`, resets timer, fetches token; `handleActiveTouch()` resets timer on active screen; `handleVisibilityChange()` pauses/resumes + wakes; `<svelte:window on:touchstart on:mousedown>`; `onMount` + `onDestroy` lifecycle; template: loading/"Starting up…", active/`KioskDisplay`, sleeping placeholder `<!-- KioskSleep wired in T011 -->`; header with Planet logo and connectivity dot span (replaced by `ConnectivityIndicator` in T014)

**Checkpoint**: All `kioskPage.svelte.test.ts` tests pass (Green). State machine, token fetch, caching, deduplication, and timer logic fully verified by unit tests. **Note**: the sleep screen visual (`KioskSleep`) is not wired until T011 — during this phase `kioskState === 'sleeping'` renders a placeholder comment. End-to-end visual verification of the sleep screen requires T011 to be complete.

---

## Phase 4: User Story 2 — Sleep Screen Appearance (Priority: P2)

**Goal**: `KioskSleep.svelte` is the visual sleep overlay — black screen, Planet logo, rotating
multilingual "Touch to start" subtitle. It renders on top of `KioskDisplay` via z-index so the QR
continues rotating in the background.

**Independent Test**: Trigger the sleep screen — verify black background, centred Planet logo,
"Touch to start" cycling through all 10 languages every 3 s with 300ms fade.

### Tests for User Story 2 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY**: Write tests, confirm they FAIL, then create `KioskSleep.svelte`.

- [X] T010 [US2] Write `packages/frontend/tests/unit/KioskSleep.test.ts` — cover: renders Planet logo element; displays `KIOSK_LANGUAGES[0].touchToStart` on mount; `onWake` prop is called on `touchstart` event; `onWake` prop is called on `mousedown` event; after `SUBTITLE_ROTATION_MS` ms (vi.useFakeTimers), subtitle advances to `KIOSK_LANGUAGES[1].touchToStart`; `subtitleVisible` toggles false→true during rotation cycle; interval cleared on component destroy

### Implementation for User Story 2

- [X] T011 [US2] Create `packages/frontend/src/lib/components/KioskSleep.svelte` — `position:fixed; inset:0; z-index:100; background:#000000`; Planet logo centred, white; `touchToStart` subtitle rotates through `KIOSK_LANGUAGES` using `SUBTITLE_ROTATION_MS` interval + `SUBTITLE_FADE_MS` CSS transition; `onWake: () => void` prop bound to `on:touchstart|preventDefault` and `on:mousedown`; `onDestroy` clears interval; wire `<KioskSleep {onWake}={handleWake} />` into `{:else if kioskState === 'sleeping'}` block in `+page.svelte` (replacing placeholder from T009)

**Checkpoint**: All `KioskSleep.test.ts` tests pass (Green). Sleep screen renders correctly and wakes the kiosk on touch/click. Text contrast ≥ 21:1 (white on black).

---

## Phase 5: User Story 3 — Offline Resilience (Priority: P3)

**Goal**: The connectivity indicator turns amber (not red) when displaying a cached token. A new
`ConnectivityIndicator` component encapsulates the permanent/touch display modes.

**Independent Test**: Block the token API after first QR load — QR remains, dot turns amber, no
error shown. Unblock — dot returns to green on next rotation.

### Tests for User Story 3 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY**: Write tests, confirm they FAIL, then create `ConnectivityIndicator.svelte`.

- [X] T012 [P] [US3] Write `packages/frontend/tests/unit/ConnectivityIndicator.test.ts` — cover: renders with green colour (`#22c55e`) when `isOnline=true`; renders with amber colour (`#f59e0b`) when `isOnline=false`; in `mode='permanent'` the dot element is always visible; in `mode='touch'` the dot is hidden (opacity 0 / display none) by default; in `mode='touch'` the dot becomes visible after a `touchstart` event on the indicator area; in `mode='touch'` the dot is hidden again after `INDICATOR_REVEAL_MS` ms (vi.useFakeTimers); reveal timer is cleared on destroy

### Implementation for User Story 3

- [X] T013 [US3] Create `packages/frontend/src/lib/components/ConnectivityIndicator.svelte` — 12×12 px circle; green (`#22c55e`) when `isOnline=true`, amber (`#f59e0b`) when `isOnline=false`; `mode: 'permanent' | 'touch'` prop; in touch mode: hidden by default, revealed for `INDICATOR_REVEAL_MS` ms on `touchstart`/`mousedown` on the indicator wrapper; touch target area is the top-right header corner (minimum 44×44 px hit area around the 12×12 dot, matching the existing header dot position from spec 006); `clearTimeout` in `onDestroy`
- [X] T014 [P] [US3] Integrate `ConnectivityIndicator` into `packages/frontend/src/routes/kiosk/+page.svelte` — import `ConnectivityIndicator` and `INDICATOR_MODE` from `kioskConfig`; replace `<span class="connectivity-dot" ...>` in the header with `<ConnectivityIndicator {isOnline} mode={INDICATOR_MODE} />`; remove now-unused `window online`/`offline` event listeners (already removed in T009)

**Checkpoint**: All `ConnectivityIndicator.test.ts` tests pass (Green). Connectivity indicator turns amber on API failure and green on recovery. Touch mode hides/reveals correctly.

---

## Phase 6: User Story 4 — Fixed QR Mode for Testing (Priority: P4)

**Goal**: Confirm `KIOSK_FIXED_QR=true` prevents token rotation without breaking countdown or
subtitle cycling. This story's implementation is entirely within `kioskConfig.ts` (T002) and
`+page.svelte` (T009); this phase is a targeted verification gate.

**Independent Test**: Set `PUBLIC_KIOSK_FIXED_QR=true`, load kiosk — QR never changes across
rotation cycles; countdown and subtitle continue cycling; connectivity dot still reflects real
API status.

- [X] T015 [P] [US4] Verify `packages/frontend/tests/unit/kioskPage.svelte.test.ts` (written in T008) contains all three of these named test cases — if any are absent, add them now **before any code changes** (no new production code is added in Phase 6; tests only): (1) `'KIOSK_FIXED_QR=true: handleRotation returns existing qrUrl without calling fetchToken'`; (2) `'KIOSK_FIXED_QR=true: countdown resets to QR_ROTATION_SECONDS after rotation'`; (3) `'KIOSK_FIXED_QR=true: isOnline still reflects real API reachability'`
- [X] T016 [P] [US4] Verify `packages/frontend/src/routes/kiosk/+page.svelte` `handleRotation` branch for `KIOSK_FIXED_QR` has a `// FOR TESTING ONLY` comment; verify `packages/frontend/src/lib/kiosk/kioskConfig.ts` `KIOSK_FIXED_QR` export has a `// FOR TESTING ONLY — never true in production` comment. **No new production code is added in this task — comments only.**

**Checkpoint**: All US4 acceptance scenarios covered by passing tests. `// FOR TESTING ONLY` comments present on all FIXED_QR branches.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Structured logging (FR-016), full regression check, file-size validation.

- [X] T017 Add structured JSON `console.log` calls to `packages/frontend/src/routes/kiosk/+page.svelte` for the following events: sleep transition (`{ event: 'sleep' }`), wake transition (`{ event: 'wake', source: 'touch'|'visibility' }`), token fetch success (`{ event: 'token_fetched', online: true }`), token fetch failure with cache fallback (`{ event: 'token_fetch_failed', usingCache: true }`), connectivity state change (`{ event: 'connectivity_change', isOnline: boolean }`) — per FR-016
- [X] T018 [P] Run full frontend test suite — `pnpm --filter frontend test` — confirm all spec 006 tests (`kioskLanguages`, `KioskDisplay`, `kioskPage.server`, `KioskSubtitle`) still pass alongside all new tests; zero regressions
- [X] T019 [P] Verify file size discipline — confirm none of the following files exceed 150 lines: `kioskConfig.ts`, `kioskLanguages.ts`, `KioskSleep.svelte`, `ConnectivityIndicator.svelte`, `KioskDisplay.svelte`, `+page.svelte`; decompose any file approaching the limit before merging. **Manual visual verification (M1/FR-003/FR-004)**: open the kiosk in Chrome DevTools → Animations panel; confirm the active→sleep fade is 800 ms (`SLEEP_FADE_MS`) and the sleep→active fade is 400 ms (`QR_FADE_MS`).
- [X] T020 [P] Verify SC-004 WCAG contrast — add a unit test to `packages/frontend/tests/unit/KioskSleep.test.ts` asserting: the sleep screen root element has `background` containing `#000000`; text elements have `color` containing `#ffffff`; add a comment `// SC-004: #ffffff on #000000 = 21:1 contrast ratio (WCAG AAA maximum)` confirming the mathematical contract. No external accessibility library required — the values are hardcoded constants

**Checkpoint**: All 20 tasks complete. Full test suite green. No file exceeds 150 lines. FR-001 through FR-016 and SC-001 through SC-006 all covered.

---

## Dependencies (Story Completion Order)

```
T001 → T002 → T003 (setup, sequential)

T004 ┐
     ├→ T006 (kioskLanguages — needed for US2)
T005 ┘
     └→ T007 (KioskDisplay — needed for US1)

T002 + T006 + T007 → T008 → T009 (US1 — state machine, blocking US2/US3/US4)

T009 + T006 → T010 → T011 (US2 — KioskSleep component)

T002 + T009 → T012 → T013 → T014 (US3 — ConnectivityIndicator)

T009 → T015 + T016 (US4 — verification only)

T011 + T013 + T014 + T016 → T017 → T018 + T019 + T020 (polish, parallel)
```

---

## Parallel Execution Examples

**After T001 completes** — run T002 and T003 in sequence; T004 and T005 in parallel.

**In Phase 2** — T004 and T005 are fully parallel (different test files). T006 follows T004; T007
follows T005. T006 and T007 can run in parallel with each other.

**US2 and US3 in parallel after T009** — T010 (KioskSleep test) and T012 (ConnectivityIndicator
test) can be written simultaneously. T011 (KioskSleep impl) and T013 (ConnectivityIndicator impl)
can also run in parallel.

**At the end** — T018 (test suite), T019 (file size audit + fade animation check), and T020 (SC-004 contrast test) run in parallel.

---

## Implementation Strategy

**MVP (deliver US1 first)**:
Complete Phases 1–3 (T001–T009). At this point the kiosk has a working state machine with sleep/wake
lifecycle, offline caching, and fixed QR mode — all core FR-001–FR-014 are satisfied. The sleep
screen renders a placeholder (no `KioskSleep` component yet), but the state transitions and tests
are all green.

**Increment 2 (US2 — visual polish)**:
Add `KioskSleep.svelte` (T010–T011). Sleep screen now looks correct with brand assets, rotating
subtitle, and proper touch/wake behaviour.

**Increment 3 (US3 — resilience UX)**:
Add `ConnectivityIndicator.svelte` and integrate (T012–T014). Staff can now visually distinguish
live vs cached token state.

**Increment 4 (US4 + polish)**:
Verify fixed QR coverage (T015–T016), add structured logging (T017), run regression + audit
(T018–T019), verify SC-004 contrast (T020).
