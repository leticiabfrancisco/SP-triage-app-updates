# Implementation Plan: Kiosk Sleep Mode & Resilience

**Branch**: `007-kiosk-sleep-resilience` | **Date**: 2026-05-27 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/007-kiosk-sleep-resilience/spec.md`

## Summary

Extend the spec 006 kiosk display with three capabilities: (1) **sleep mode** — a branded black
screen with Planet logo and rotating multilingual "Touch to start" prompt, activated after
`PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS` of inactivity; (2) **offline resilience** — the kiosk
continues displaying a valid QR code during API outages by falling back to the last cached token,
with the connectivity dot turning amber to signal degraded state to staff; (3) **fixed QR mode** —
a development flag (`PUBLIC_KIOSK_FIXED_QR=true`) that prevents QR rotation so developers can scan
the same code repeatedly.

The architectural approach moves token-fetch responsibility from `KioskDisplay.svelte` to the
`+page.svelte` shell, enabling centralised caching, deduplication of concurrent fetches, and the
`KIOSK_FIXED_QR` bypass. No new API endpoints are required.

## Technical Context

**Language/Version**: TypeScript 5.x (Frontend only — no API changes)
**Primary Dependencies**: SvelteKit 2, Svelte 4 — no new npm packages
**Storage**: N/A (cached token URL is in-memory only; not persisted across page refresh)
**Testing**: Vitest 2 (frontend unit tests); existing API integration tests unchanged
**Target Platform**: Chrome latest 2 versions (desktop kiosk mode); touch-capable
**Project Type**: Web application (Frontend SvelteKit CSR — `ssr = false` on kiosk route)
**Performance Goals**: Sleep entry within 2 s of timeout elapsing; wake + fresh QR within 1 s of touch
**Constraints**: No new npm packages; all files ≤ 150 lines; no API changes; `KIOSK_FIXED_QR` never `true` in production
**Scale/Scope**: 3 new source files, 4 modified source files, 6 test files (3 new, 3 updated)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. SOLID Design** — Each component has a single responsibility:
  - `kioskConfig.ts`: pure constants/config — no behaviour.
  - `+page.svelte`: owns state machine, fetch lifecycle, sleep timer. No rendering logic beyond state routing.
  - `KioskDisplay.svelte`: owns countdown and rotation callback. No fetch logic.
  - `KioskSleep.svelte`: owns sleep screen rendering and subtitle rotation. No state machine knowledge.
  - `ConnectivityIndicator.svelte`: owns dot colour and display-mode reveal logic. Receives `isOnline` + `mode`.
  - `kioskLanguages.ts`: pure data — no behaviour.

- [x] **II. Test-First** — All test files listed in the Test Plan section below and written before
  their corresponding source files. Failing (Red) states are described per test file.

- [x] **III. Simplicity** — In-flight promise guard for deduplication is a single variable + early
  return. Sleep disabled via `=== 0` guard at call site. `KioskSleep` uses z-index overlay (no
  unmount/remount of KioskDisplay) for simplicity and QR freshness on wake. No new npm packages.

- [x] **IV. File Size Discipline** — Estimated line counts:
  - `kioskConfig.ts`: ~20 lines ✓
  - `KioskSleep.svelte`: ~80 lines ✓
  - `ConnectivityIndicator.svelte`: ~45 lines ✓
  - `KioskDisplay.svelte` (refactored): ~65 lines ✓
  - `+page.svelte` (rewritten): ~130 lines ✓ (state machine + fetch + template + styles)
  - `kioskLanguages.ts` (extended): ~28 lines ✓

- [x] **V. Deliberate Design** — State machine, entity model, component interfaces, and all key
  decisions documented in `data-model.md` and `research.md` before tasks are generated.

*Post-design re-check: all gates still pass after Phase 1.*

## Project Structure

### Documentation (this feature)

```text
specs/007-kiosk-sleep-resilience/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0 output — translations, dedup, indicator decisions
├── data-model.md        # Phase 1 output — state machine, entities, component interfaces
├── quickstart.md        # Phase 1 output — env vars and test scenarios
└── tasks.md             # Phase 2 output (/speckit.tasks — not created by /speckit.plan)
```

### Source Code

```text
packages/frontend/src/
├── lib/
│   ├── kiosk/
│   │   ├── kioskLanguages.ts           (MODIFY) add touchToStart to KioskLanguageEntry + all 10 entries
│   │   └── kioskConfig.ts              (NEW) all timing constants + env-var feature flags
│   └── components/
│       ├── KioskDisplay.svelte         (MODIFY) new prop interface; fetch moves to +page.svelte
│       ├── KioskSleep.svelte           (NEW) sleep screen overlay with rotating subtitle
│       └── ConnectivityIndicator.svelte(NEW) green/amber dot with permanent/touch display mode
└── routes/
    └── kiosk/
        └── +page.svelte                (MODIFY) full replacement — state machine + fetch + sleep

packages/frontend/tests/unit/
├── kioskConfig.test.ts                 (NEW) constants + env-var parsing tests
├── kioskLanguages.test.ts              (MODIFY) add touchToStart assertions for all 10 entries
├── KioskSleep.test.ts                  (NEW) sleep screen rendering + subtitle rotation + wake events
├── ConnectivityIndicator.test.ts       (NEW) dot colour + touch mode reveal/hide
├── KioskDisplay.test.ts                (MODIFY) update for new prop interface; remove fetch tests
└── kioskPage.svelte.test.ts            (NEW) state machine: loading/active/sleeping transitions
```

**Structure Decision**: Frontend-only change. Two-package monorepo — only `packages/frontend`
changes. No new top-level packages. No API changes.

## Test Plan

*Listed before implementation tasks per Constitution Principle II.*

| Test File | Tests First Written (Red) | Covers |
|---|---|---|
| `kioskConfig.test.ts` | `KIOSK_SLEEP_TIMEOUT_MS` = 600 000 when env unset; = 0 when env = '0'; `KIOSK_FIXED_QR` false when unset; true when 'true'; `INDICATOR_MODE` defaults to 'permanent' | FR-001, FR-012 |
| `kioskLanguages.test.ts` | Each of 10 entries has `touchToStart` string; Arabic `touchToStart` is non-empty RTL | FR-006 |
| `KioskSleep.test.ts` | Renders sleep screen; logo present; first `touchToStart` shown; `onWake` called on touchstart; `onWake` called on mousedown; subtitle advances after `SUBTITLE_ROTATION_MS`; timer cleared on destroy | FR-004, FR-005, FR-006, FR-007 |
| `ConnectivityIndicator.test.ts` | Green dot when `isOnline=true`; amber dot when `isOnline=false`; permanent mode: always visible; touch mode: hidden by default; touch mode: visible for `INDICATOR_REVEAL_MS` after touch; hidden again after timeout | FR-011 |
| `KioskDisplay.test.ts` (updated) | Accepts `qrUrl`, `isOnline`, `isPaused`, `onRotate` props; renders QR img from `qrUrl`; countdown decrements; `onRotate` called when countdown hits 0; tick skipped when `isPaused=true` | FR-008, FR-009, FR-012 |
| `kioskPage.svelte.test.ts` | Shows "Starting up…" on init fetch fail + no cache; shows KioskDisplay on fetch success; `cachedUrl` populated after success; rotation uses cache on fetch fail; sleep timer fires → state=sleeping; touch resets sleep timer; `handleWake` → state=active + fetches token; `handleWake` uses cache on fetch fail; `isPaused=true` on visibility hidden; `isPaused=false` + wake on visibility visible; `KIOSK_FIXED_QR=true` → rotation skips fetch; all timers + listeners removed on destroy; in-flight fetch deduplication | FR-001–FR-014 |

## Design Decisions

### 1. Fetch Responsibility Shift

Token fetching moves from `KioskDisplay.svelte` to `+page.svelte`. `KioskDisplay` receives
`qrUrl: string` and an `onRotate: () => Promise<string>` callback. This enables:
- Centralised `cachedUrl` for offline fallback
- `fetchInFlight` deduplication guard across all wake triggers
- `KIOSK_FIXED_QR` bypass without coupling the display component to config

### 2. Sleep Screen as z-index Overlay (not conditional render)

`KioskSleep.svelte` uses `position: fixed; inset: 0; z-index: 100`. `KioskDisplay` continues
rendering in the DOM behind the sleep screen. Benefit: QR code rotates in the background during
sleep, so wake immediately shows a fresh (or near-fresh) code without an extra fetch delay.

### 3. Connectivity Indicator Semantics Change

The existing `window online/offline` events (spec 006) are replaced by `isOnline` derived from
`fetchToken()` success/failure. Browser online/offline events do not reflect API reachability.
Colour changes from green/red (spec 006) to green/amber (spec 007) to avoid alarming shoppers.

### 4. ConnectivityIndicator as Separate Component

Extracted to `ConnectivityIndicator.svelte` to keep `+page.svelte` under 150 lines and to give
display-mode reveal logic a single testable home. Receives `isOnline` and `mode` as props.

### 5. `KioskLanguageEntry.touchToStart` Field Addition

`touchToStart` is added to the existing `KioskLanguageEntry` interface and all 10 array entries.
No secondary array is created. `KioskSleep.svelte` reads `entry.touchToStart` directly.
See `research.md` Decision 1 for all 10 translations.

## Complexity Tracking

No constitution violations — no entries required.
