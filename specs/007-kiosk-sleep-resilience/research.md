# Research: Kiosk Sleep Mode & Resilience

**Feature**: `007-kiosk-sleep-resilience`
**Phase**: 0 — Research & Unknowns Resolution
**Date**: 2026-05-27

---

## Decision 1: "Touch to Start" Translations (all 10 supported languages)

**Decision**: Add a `touchToStart` field to `KioskLanguageEntry` in `kioskLanguages.ts` with the
translations below. The existing `KIOSK_LANGUAGES` array is extended in place — no new array or
export is needed.

| Code | Language | Translation |
|------|----------|-------------|
| `en` | English | Touch to start |
| `zh-Hans` | 简体中文 | 触摸以开始 |
| `zh-Hant` | 繁體中文 | 觸摸以開始 |
| `ko` | 한국어 | 시작하려면 터치하세요 |
| `ar` | العربية | المس للبدء |
| `pt` | Português | Toque para começar |
| `es` | Español | Toca para empezar |
| `hi` | हिन्दी | शुरू करने के लिए स्पर्श करें |
| `fr` | Français | Touchez pour commencer |
| `ja` | 日本語 | タッチして開始 |

**Rationale**: Extending the existing entry type keeps all language data co-located. `KioskSleep`
reads `entry.touchToStart` directly from `KIOSK_LANGUAGES`; no secondary array is required.

**Alternatives considered**:
- A separate `KIOSK_SLEEP_PHRASES` array — rejected; duplicates language/dir metadata already on
  `KIOSK_LANGUAGES`, violating DRY.
- Using the existing `text` field (e.g., "Scan to start…") on the sleep screen — rejected;
  semantically wrong; sleep screen prompt must be touch-oriented.

---

## Decision 2: Fetch Deduplication Pattern

**Decision**: Use an in-flight promise guard — a module-scoped variable
`let fetchInFlight: Promise<string | null> | null = null` in `+page.svelte`. When `fetchToken` is
called and a fetch is already in progress, the existing promise is returned instead of starting a
new request. The guard is cleared in a `finally` block.

```typescript
let fetchInFlight: Promise<string | null> | null = null;

async function fetchToken(): Promise<string | null> {
  if (fetchInFlight) return fetchInFlight;
  fetchInFlight = _doFetch().finally(() => { fetchInFlight = null; });
  return fetchInFlight;
}
```

**Rationale**: This is the simplest deduplication pattern available without introducing a library
or additional abstraction. It covers the race condition where `visibilitychange` and a sleep-screen
touch event both trigger `handleWake` within the same tick — both callers await the same promise
and receive the same result.

**Alternatives considered**:
- A boolean `isFetching` flag with early return — rejected; callers would get `null` instead of
  awaiting the actual result, requiring additional retry logic.
- RxJS `switchMap` / AbortController cancellation — rejected; over-engineered for a single fetch
  call site; no cancellation benefit when the result is shared.

---

## Decision 3: Connectivity Indicator — Semantic Change

**Decision**: The connectivity dot in `+page.svelte` changes from browser-level connectivity
(`navigator.onLine` → green/red) to API-reachability-based (`isOnline` state from `fetchToken`
→ green/amber). The dot colour changes are:

| State | Colour | Meaning |
|-------|--------|---------|
| API reachable, fresh token displayed | Green (`#22c55e`) | Fully connected |
| API unreachable, cached token displayed | Amber (`#f59e0b`) | Degraded — staff aware |

The `window online`/`offline` event listeners are removed from `+page.svelte`.

**Rationale**: Browser online/offline events reflect general network connectivity, not API
reachability. A device can be online (Wi-Fi connected) but unable to reach the token API (firewall,
server restart). The spec requires the dot to reflect actual token-fetch success/failure.

**Alternatives considered**:
- Keep both signals, show amber when either offline — rejected; adds complexity with marginal
  benefit; API reachability subsumes general connectivity for this use case.

---

## Decision 4: Connectivity Indicator Display Mode

**Decision**: A new `ConnectivityIndicator.svelte` component encapsulates the dot rendering and
`touch` reveal logic. It accepts `isOnline: boolean` and `mode: 'permanent' | 'touch'`. In `touch`
mode, the dot is hidden by default and shown for `INDICATOR_REVEAL_MS` (3 000 ms) after the
indicator corner area is tapped.

**Rationale**: Extracting to a component keeps `+page.svelte` under the 150-line limit and gives
`ConnectivityIndicator` a single, testable responsibility (display mode management). The component
is ~40 lines — well within the file-size limit.

**Alternatives considered**:
- Inline `touch` reveal in `+page.svelte` — rejected; pushes `+page.svelte` past ~150 lines when
  combined with the sleep-state machine and fetch logic.
- CSS-only hover reveal — rejected; kiosk runs in touch mode; `:hover` is unreliable on touch
  devices.

---

## Decision 5: Sleep Timeout of `0` — Implementation Guard

**Decision**: `kioskConfig.ts` exports `KIOSK_SLEEP_TIMEOUT_MS`. When the raw env value parses to
`0`, the exported value is `0`. In `+page.svelte`, `resetSleepTimer` is a no-op when
`KIOSK_SLEEP_TIMEOUT_MS === 0` — no `setTimeout` is ever queued.

```typescript
// kioskConfig.ts
const raw = parseInt(PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS ?? '600', 10);
export const KIOSK_SLEEP_TIMEOUT_MS = Number.isNaN(raw) ? 600_000 : raw * 1_000;

// +page.svelte
function resetSleepTimer() {
  if (KIOSK_SLEEP_TIMEOUT_MS === 0) return; // sleep disabled
  if (sleepTimer) clearTimeout(sleepTimer);
  sleepTimer = setTimeout(() => { kioskState = 'sleeping'; }, KIOSK_SLEEP_TIMEOUT_MS);
}
```

**Rationale**: Checking `=== 0` at call time (not at config time) keeps config purely declarative.
The guard is a single `if` — minimal complexity for a clearly-defined edge case.

**Alternatives considered**:
- Treating `0` as "sleep immediately" — rejected; resolved in clarification session; `0` means
  sleep disabled.
- Exporting a derived `SLEEP_ENABLED` boolean — rejected; over-engineering; the `=== 0` check
  is self-documenting.
