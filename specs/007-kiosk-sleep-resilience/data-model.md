# Data Model: Kiosk Sleep Mode & Resilience

**Feature**: `007-kiosk-sleep-resilience`
**Phase**: 1 — Design
**Date**: 2026-05-27

---

## State Machine: Kiosk Display

The kiosk page shell (`+page.svelte`) owns a single state variable `kioskState` with three values.
All state transitions are driven by events or timers; no external store is required.

```
                    ┌─────────────────────────────────────────────────────────────────┐
                    │                         LOADING                                 │
                    │  • fetchToken() in progress                                     │
                    │  • Shows "Starting up…"                                         │
                    └──────────────────────────┬──────────────────────────────────────┘
                                               │ token fetch succeeds OR cachedUrl exists
                                               ▼
          ┌──────────────────────────────────────────────────────────────────────────────┐
          │                              ACTIVE                                          │
          │  • KioskDisplay shown with current qrUrl                                    │
          │  • Inactivity timer running (if KIOSK_SLEEP_TIMEOUT_MS > 0)                │
          │  • Token rotation via onRotate callback                                     │
          │  • ConnectivityIndicator reflects isOnline                                  │
          └───────────────┬──────────────────────────────────────────────────┬──────────┘
                          │ inactivity timer fires                           ▲
                          ▼                                                   │ touch / visibilitychange:visible
          ┌───────────────────────────────────────────────────────────────────┐
          │                            SLEEPING                               │
          │  • KioskSleep overlay shown (z-index: 100)                        │
          │  • KioskDisplay continues rendering behind sleep screen           │
          │  • QR rotation paused (isPaused=true)                             │
          │  • Inactivity timer cleared                                       │
          └───────────────────────────────────────────────────────────────────┘

  LOADING → ACTIVE:     fetchToken() succeeds; OR fetch fails and cachedUrl exists
  LOADING → LOADING:    fetchToken() fails, no cache → setTimeout(initialise, OFFLINE_RETRY_MS)
  ACTIVE → SLEEPING:    inactivity timer fires (after KIOSK_SLEEP_TIMEOUT_MS of no touch)
  SLEEPING → ACTIVE:    touch on sleep screen OR visibilitychange:visible fires handleWake()
  ACTIVE (hidden tab):  visibilitychange:hidden → isPaused = true (no state change)
  ACTIVE (tab returns): visibilitychange:visible → isPaused = false + handleWake()
```

---

## Entities

### KioskState

Managed by `+page.svelte` script block. Not a Svelte store — plain reactive variable.

| Field | Type | Values | Description |
|-------|------|--------|-------------|
| `kioskState` | `'loading' \| 'active' \| 'sleeping'` | — | Current display state |
| `qrUrl` | `string` | Valid JWT URL | URL embedded in QR code; empty string on init |
| `isOnline` | `boolean` | `true / false` | Set to `true` on fetch success, `false` on failure |
| `cachedUrl` | `string` | Valid JWT URL or `''` | Last successful token URL; survives rotation failures |
| `isPaused` | `boolean` | `true / false` | Pauses `KioskDisplay` countdown when tab is hidden |
| `fetchInFlight` | `Promise<string\|null> \| null` | — | In-flight deduplication guard; not rendered |

---

### InactivityTimer

Managed by `+page.svelte`. A single `setTimeout` reference.

| Field | Type | Description |
|-------|------|-------------|
| `sleepTimer` | `ReturnType<typeof setTimeout> \| null` | Reference to active sleep countdown |

**Lifecycle**:
- Created/reset on: `onMount` (after first token), every touch/mousedown on the active screen
- Cleared on: transition to `sleeping`, `onDestroy`
- Guard: no timer created when `KIOSK_SLEEP_TIMEOUT_MS === 0` (sleep disabled)

---

### CachedToken

In-memory only. Populated by `+page.svelte` after every successful `fetchToken()` call. Not a
class or store — a plain `let cachedUrl: string` variable.

| Property | Description |
|----------|-------------|
| Scope | Component-scoped (lost on page refresh) |
| Populated | After each successful `fetchToken()` response |
| Used | When `fetchToken()` fails and `cachedUrl !== ''` |
| Stale token | Displayed without error until API recovers; fresh fetch on next rotation |

---

### ConnectivityState

The `isOnline` boolean drives the `ConnectivityIndicator` component.

| `isOnline` | Indicator colour | Meaning |
|------------|-----------------|---------|
| `true` | Green (`#22c55e`) | Fresh token from API |
| `false` | Amber (`#f59e0b`) | Displaying cached token; API unreachable |

---

## Component Interfaces (changed/new)

### `KioskDisplay.svelte` — new props (breaking change from spec 006)

```typescript
export let qrUrl: string;         // Current QR URL — managed by parent
export let isOnline: boolean;     // Drives connectivity indicator colour (passed to ConnectivityIndicator)
export let isPaused: boolean;     // Pauses countdown ticks when true
export let onRotate: () => Promise<string>; // Parent callback — returns next URL on rotation
```

> **Removed props**: `airport`, `location`, `kiosk_id` — fetch logic moves entirely to `+page.svelte`.

---

### `KioskSleep.svelte` — new component

```typescript
export let onWake: () => void; // Called on touchstart / mousedown
```

Internally manages subtitle rotation through `KIOSK_LANGUAGES[n].touchToStart` with
`SUBTITLE_ROTATION_MS` interval, `SUBTITLE_FADE_MS` transition.

---

### `ConnectivityIndicator.svelte` — new component

```typescript
export let isOnline: boolean;
export let mode: 'permanent' | 'touch'; // From INDICATOR_MODE config
```

In `touch` mode: hidden by default; revealed for `INDICATOR_REVEAL_MS` ms after the indicator
corner area receives a `touchstart` or `mousedown`.

---

### `kioskConfig.ts` — new module (all exports)

| Export | Type | Value / Source |
|--------|------|----------------|
| `QR_ROTATION_SECONDS` | `number` | `20` (constant) |
| `SUBTITLE_ROTATION_MS` | `number` | `3000` |
| `QR_FADE_MS` | `number` | `400` |
| `SUBTITLE_FADE_MS` | `number` | `300` |
| `OFFLINE_RETRY_MS` | `number` | `5000` |
| `SLEEP_FADE_MS` | `number` | `800` |
| `INDICATOR_REVEAL_MS` | `number` | `3000` |
| `KIOSK_SLEEP_TIMEOUT_MS` | `number` | `parseInt(PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS ?? '600') * 1000`; `0` = disabled |
| `KIOSK_FIXED_QR` | `boolean` | `PUBLIC_KIOSK_FIXED_QR === 'true'`; dev-only |
| `INDICATOR_MODE` | `'permanent' \| 'touch'` | `PUBLIC_KIOSK_INDICATOR_MODE`; default `'permanent'` |

---

### `KioskLanguageEntry` — interface extension

```typescript
export interface KioskLanguageEntry {
  code: string;
  label: string;
  dir: 'ltr' | 'rtl';
  text: string;         // existing — "Scan to start…" subtitle
  touchToStart: string; // NEW — "Touch to start" for sleep screen
}
```
