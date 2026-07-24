# Spec: Tax Free Shopper — Iteration 4b: Kiosk Sleep Mode & Resilience

## Overview

This iteration extends the kiosk display built in Iteration 4a with three enhancements: sleep mode (branded screensaver after inactivity), offline resilience (cached JWT fallback when the API is unreachable), and fixed QR mode (non-rotating QR for testing). It also adds visibility change handling so the kiosk recovers correctly when the browser tab regains focus.

## Goals

- Implement sleep mode that activates after a configurable idle timeout
- Show a branded sleep screen (black, Planet logo, rotating "Touch to start")
- Wake the kiosk on touch and fetch a fresh token immediately
- Handle visibility change — wake and refresh on tab refocus, pause polling when hidden
- Cache the last valid JWT in memory and use it when the API is unreachable
- Support fixed QR mode via environment variable for testing
- All unit and integration tests pass

## Non-Goals

- No new API endpoints — all backend work was completed in 4a
- No proof of presence recording — that is iteration 5
- No analytics — that is iteration 6

---

## How Sleep Mode Works

- Inactivity is measured from the last touch/mousedown event on the kiosk page
- After `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS` (default 600 = 10 minutes) with no touch, the screen fades to the sleep screen
- The sleep screen is full-screen black with the Planet logo and a rotating "Touch to start" subtitle
- Any touch or mousedown on the sleep screen immediately wakes the kiosk
- On wake: sleep screen fades out, QR screen fades in, a fresh token is fetched, all timers reset
- Visibility change (browser tab regains focus) also triggers a wake

## How Offline Resilience Works

- Every successfully fetched JWT is cached in memory (`cachedUrl`)
- If the API call fails during rotation, `cachedUrl` is used instead
- The countdown and rotation continue normally — no error shown to shoppers
- A small amber connectivity dot (visible to staff) indicates cached mode
- When connectivity resumes, the next successful poll replaces the cached token
- On first load failure (no cached token), "Starting up…" is shown and retried every 5 seconds (already implemented in 4a — this iteration ensures the cache persists correctly across rotations)

## How Fixed QR Mode Works

- When `PUBLIC_KIOSK_FIXED_QR=true`, `onRotate` returns the current URL without fetching a new token
- The countdown and subtitle still rotate normally
- The connectivity dot still reflects real API status
- Used for development and testing only

---

## User Stories

### US-01: Sleep Mode Activation

**As a** kiosk running unattended,
**I want** to enter sleep mode after a period of inactivity,
**So that** energy is conserved and the screen remains in good condition during quiet periods.

**Acceptance Criteria:**
- Sleep timeout is `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS` — default 600 seconds (10 minutes)
- The timer resets on every touch or mousedown event on the active kiosk screen
- After the timeout elapses with no touch, the screen fades to the sleep screen (800ms fade)
- The QR rotation and subtitle timers continue running in the background during sleep
- The sleep timeout is measured from the last touch — not from page load

---

### US-02: Sleep Screen

**As a** kiosk in sleep mode,
**I want** to show a branded sleep screen,
**So that** the display looks intentional and professional rather than broken.

**Acceptance Criteria:**
- Sleep screen background is `#000000` (full screen)
- Planet logo (`·P` wordmark) is centred, white
- "Touch to start" subtitle rotates through all 10 languages using `KIOSK_PHRASES[n].touchToStart`
- Subtitle rotation uses the same fade-out (300ms) / fade-in (300ms) pattern as the main screen
- Subtitle rotation interval is 3 seconds — same as main screen
- No other UI elements are visible on the sleep screen
- The sleep screen is WCAG 2.1 AA compliant (white on black — contrast ratio 21:1)

---

### US-03: Wake from Sleep

**As a** shopper or staff member approaching the kiosk,
**I want** to touch the screen to wake it,
**So that** the QR code is immediately visible and scannable.

**Acceptance Criteria:**
- Any `touchstart` or `mousedown` event on the sleep screen wakes the kiosk
- On wake:
  - Sleep screen fades out (400ms)
  - QR screen fades in (400ms)
  - A fresh token is fetched immediately from the API
  - The QR code updates with the new token
  - The countdown resets to the full rotation interval
  - The inactivity timer resets
- If the token fetch fails on wake, the cached URL is used

---

### US-04: Visibility Change Handling

**As a** kiosk whose browser tab may lose focus or be backgrounded,
**I want** the page to detect when it regains visibility and recover immediately,
**So that** the QR code is always fresh when the kiosk comes back into view.

**Acceptance Criteria:**
- A `visibilitychange` event listener is registered on `onMount` and removed on `onDestroy`
- When `document.visibilityState === 'visible'`:
  - If sleeping, the kiosk wakes
  - A fresh token is fetched immediately
  - The countdown resets to the full rotation interval
  - The inactivity timer resets
- When `document.visibilityState === 'hidden'`:
  - The countdown timer pauses (skips its tick)
  - No API calls are made
- The listener is correctly removed on component destroy — no memory leaks

---

### US-05: Offline Cached JWT Fallback

**As a** kiosk with intermittent connectivity,
**I want** to continue displaying a valid-looking QR code when the API is unreachable,
**So that** the screen never shows a broken or empty state during short outages.

**Acceptance Criteria:**
- Every successfully fetched JWT URL is stored in `cachedUrl` in memory
- If `fetchToken()` fails, `cachedUrl` is returned instead
- The QR rotation, countdown, and subtitle continue normally — no shopper-visible error
- The connectivity dot turns amber when using cached token, green when online
- When connectivity resumes, the next successful poll updates `cachedUrl` and the displayed QR
- If `cachedUrl` is empty and the first fetch fails, "Starting up…" is shown (already handled in 4a)

---

### US-06: Fixed QR Mode

**As a** developer testing the kiosk,
**I want** to enable a mode where the QR code does not rotate,
**So that** I can scan the same code repeatedly without it expiring.

**Acceptance Criteria:**
- When `PUBLIC_KIOSK_FIXED_QR=true`, `handleRotation()` returns the current `qrUrl` without fetching a new token
- The countdown and subtitle still rotate normally
- The connectivity dot still reflects real API status
- A `// FOR TESTING ONLY` comment is present wherever this flag is checked

---

## Constraints

- Builds directly on Iteration 4a — all 4a files are in place
- No new API endpoints
- `KioskSleep.svelte` is a new component
- The kiosk shell (`+page.svelte`) is extended — not replaced
- `kioskConfig.ts` gains `KIOSK_FIXED_QR` constant
- All timers must be cleaned up on component destroy

---

## Review & Acceptance Checklist

- [ ] Sleep activates after `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS` of no touch
- [ ] Inactivity timer resets on every touch/mousedown
- [ ] Sleep screen: black background, Planet logo, rotating "Touch to start"
- [ ] "Touch to start" rotates through all 10 languages with fade
- [ ] Touch on sleep screen wakes kiosk (fade out → fade in)
- [ ] Fresh token fetched on wake — QR updates
- [ ] Countdown resets on wake
- [ ] Inactivity timer resets on wake
- [ ] `visibilitychange` listener registered on mount, removed on destroy
- [ ] Tab becoming visible triggers wake + token fetch
- [ ] Tab becoming hidden pauses countdown
- [ ] `cachedUrl` stores last successful JWT URL
- [ ] API failure during rotation uses `cachedUrl`
- [ ] Connectivity dot amber when using cached token
- [ ] Connectivity dot green when online
- [ ] `PUBLIC_KIOSK_FIXED_QR=true` prevents token fetch on rotation
- [ ] All timers cleaned up on destroy — no memory leaks
- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] All 4a tests continue to pass
