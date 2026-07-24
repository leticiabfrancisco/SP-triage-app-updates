# Feature Specification: Kiosk Sleep Mode & Resilience

**Feature Branch**: `007-kiosk-sleep-resilience`
**Created**: 2026-05-27
**Status**: Draft

## Overview

This feature extends the kiosk display (spec 006) with three capabilities: sleep mode (a branded screensaver that activates after a configurable period of inactivity), offline resilience (the kiosk continues displaying a valid QR code during API outages by falling back to the last cached token), and fixed QR mode (a development flag that prevents the QR code from rotating so developers can scan the same code repeatedly).

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Sleep Mode Lifecycle (Priority: P1)

A kiosk left unattended at a quiet airport gate fades to a branded sleep screen after ten minutes of no interaction. The screen is black with the Planet logo and a slowly cycling "Touch to start" prompt in multiple languages. When a traveller approaches and touches the screen, the QR code immediately reappears and the inactivity timer resets.

**Why this priority**: Energy conservation and screen longevity matter for always-on airport hardware. A blank or frozen-looking screen also confuses staff and shoppers.

**Independent Test**: Navigate to `/kiosk?airport=LHR&location=Terminal5&kiosk_id=K-007`, leave the screen untouched for the configured timeout — the sleep screen should appear. Touch the screen — the QR code should reappear immediately with a fresh token.

**Acceptance Scenarios**:

1. **Given** the kiosk has been idle for the configured timeout, **When** no touch or mouse interaction has occurred, **Then** the display transitions to the sleep screen with an 800ms fade.
2. **Given** the kiosk is on the sleep screen, **When** a user touches or clicks the screen, **Then** the sleep screen fades out (400ms), the QR screen fades in (400ms), a fresh token is fetched, and the inactivity timer resets.
3. **Given** the kiosk is on the active QR screen, **When** any touch or mouse event occurs, **Then** the inactivity timer resets to zero.
4. **Given** the kiosk is sleeping, **When** the browser tab regains visibility, **Then** the kiosk wakes and fetches a fresh token.
5. **Given** the browser tab is hidden, **When** the rotation countdown reaches zero, **Then** no API call is made and the countdown pauses until the tab is visible again.

---

### User Story 2 — Sleep Screen Appearance (Priority: P2)

A staff member walking past a sleeping kiosk sees a clean black screen with the Planet logo and a rotating multilingual "Touch to start" prompt. The display looks intentional and professional rather than broken or abandoned.

**Why this priority**: Visual correctness and accessibility are important but secondary to the sleep/wake lifecycle functioning correctly.

**Independent Test**: Trigger the sleep screen — verify black background, centred Planet logo, rotating "Touch to start" text cycling through all 10 supported languages with smooth fades.

**Acceptance Scenarios**:

1. **Given** the kiosk enters sleep mode, **When** the sleep screen is shown, **Then** the background is black, the Planet logo is centred and white, and "Touch to start" is displayed.
2. **Given** the sleep screen is active, **When** the subtitle cycles, **Then** it rotates through all 10 supported languages every 3 seconds with a 300ms fade-out and 300ms fade-in.
3. **Given** the sleep screen is active, **When** evaluated for accessibility, **Then** all visible text achieves at least a 21:1 contrast ratio (WCAG 2.1 AA).

---

### User Story 3 — Offline Resilience (Priority: P3)

A kiosk at an airport gate continues showing a scannable QR code during a brief API outage. A small amber connectivity indicator is visible to staff but shoppers see no disruption. When connectivity returns, the QR updates silently.

**Why this priority**: Short connectivity blips must not render the kiosk unusable for shoppers — the display must remain functional at all times.

**Independent Test**: Start the kiosk, observe a green connectivity indicator and a working QR code. Block the token API — the QR should remain displayed using the cached token, the indicator should turn amber, and no error message should be shown. Restore connectivity — the indicator should return to green on the next rotation.

**Acceptance Scenarios**:

1. **Given** the kiosk has displayed at least one QR code, **When** the token API becomes unreachable, **Then** the last valid QR code remains displayed and the connectivity indicator turns amber.
2. **Given** the API is unreachable, **When** the rotation timer fires, **Then** the QR rotates using the cached token — no error or disruption is shown to shoppers.
3. **Given** the API was unreachable and is now reachable, **When** the next rotation occurs, **Then** a fresh token is fetched, the QR updates, and the connectivity indicator returns to green.
4. **Given** the kiosk has never successfully fetched a token and the API is unreachable, **When** the page loads, **Then** "Starting up…" is shown and retried every 5 seconds.

---

### User Story 4 — Fixed QR Mode for Testing (Priority: P4)

A developer testing the kiosk on a local machine enables a flag so the QR code does not rotate every 20 seconds. They can scan the same code repeatedly without it expiring mid-test. The countdown and subtitle continue to cycle normally so they can test those independently.

**Why this priority**: Developer experience only — no production impact.

**Independent Test**: Set `PUBLIC_KIOSK_FIXED_QR=true` and load the kiosk page — the QR code should never change across rotation cycles, but the countdown and subtitle should continue to rotate normally. The connectivity indicator should still reflect real API status.

**Acceptance Scenarios**:

1. **Given** `PUBLIC_KIOSK_FIXED_QR=true`, **When** the rotation timer fires, **Then** the QR code does not change and no new token is fetched.
2. **Given** `PUBLIC_KIOSK_FIXED_QR=true`, **When** the countdown reaches zero, **Then** the countdown resets and the subtitle continues rotating normally.
3. **Given** `PUBLIC_KIOSK_FIXED_QR=true`, **When** the connectivity indicator is visible, **Then** it still accurately reflects real API reachability.

---

### Edge Cases

- What happens if the device goes to OS-level sleep and wakes — does the browser `visibilitychange` event fire and trigger a kiosk wake?
- ~~What if the sleep timeout is set to `0`?~~ **Resolved**: `0` disables sleep entirely — the kiosk never enters sleep mode.
- ~~What if the cached token has already expired by the time connectivity returns?~~ **Resolved**: Continue displaying the stale cached QR with no shopper-visible change; a silent refresh is attempted on the next rotation tick.
- What if the tab is never refocused after going hidden — do all countdown timers remain paused indefinitely?

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The kiosk MUST enter sleep mode after `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS` of no touch or mouse interaction (default: 600 seconds); if the value is `0`, sleep mode is disabled entirely and the kiosk never sleeps
- **FR-002**: The inactivity timer MUST reset on every touch or mouse-down event on the active kiosk screen
- **FR-003**: The sleep-to-active transition MUST fade out the sleep screen (400ms) and fade in the QR screen (400ms)
- **FR-004**: The active-to-sleep transition MUST fade in the sleep screen (800ms)
- **FR-005**: The sleep screen MUST display a black background, the Planet logo centred and white, and a "Touch to start" subtitle
- **FR-006**: The sleep screen subtitle MUST cycle through all 10 supported languages every 3 seconds with a 300ms fade-out and 300ms fade-in
- **FR-007**: Any touch or mouse-down on the sleep screen MUST wake the kiosk, fetch a fresh token, and reset the inactivity timer
- **FR-008**: The kiosk MUST listen for browser visibility changes — when the tab becomes visible the kiosk MUST wake (if sleeping) and fetch a fresh token; when hidden the countdown MUST pause
- **FR-009**: Every successfully fetched token URL MUST be cached in memory
- **FR-010**: If a token fetch fails and a cached URL exists, the cached URL MUST be used for the QR — no shopper-visible error state; when connectivity returns, a fresh token is fetched silently on the next rotation tick regardless of whether the cached token has expired
- **FR-011**: The connectivity indicator MUST be amber when displaying a cached token and green when connected to the API
- **FR-012**: When `PUBLIC_KIOSK_FIXED_QR=true`, token fetches on rotation MUST be skipped — the existing QR URL is reused without change
- **FR-013**: All event listeners and timers MUST be removed and cleared when the component is destroyed — no memory leaks
- **FR-014**: If a token fetch is already in-flight when a wake event occurs (touch or `visibilitychange`), the in-flight request MUST be reused — no concurrent duplicate fetches
- **FR-015**: The connectivity indicator (green/amber dot from spec 006) MUST support two display modes controlled by `PUBLIC_KIOSK_INDICATOR_MODE`: `permanent` (always visible) or `touch` (revealed for 3 seconds after a touch on the indicator corner); default is `permanent`
- **FR-016**: The kiosk MUST emit structured JSON `console` log entries for the following events: sleep transition, wake transition, successful token fetch, token fetch failure (with fallback-to-cache), and connectivity state change (green ↔ amber)

### Key Entities

- **Kiosk State**: Either Active (showing QR) or Sleeping (showing sleep screen) — transitions driven by inactivity timeout, touch events, and browser visibility changes
- **Connectivity Indicator**: The green/amber dot implemented in spec 006, displayed on the active QR screen; display mode is configurable via `PUBLIC_KIOSK_INDICATOR_MODE` (`permanent` or `touch`)
- **Inactivity Timer**: Measures elapsed time since the last user interaction; triggers the sleep transition when it exceeds the configured threshold

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The kiosk enters sleep mode within 2 seconds of the configured timeout elapsing with no interaction
- **SC-002**: The kiosk wakes and displays a fresh QR code within 1 second of a touch event on the sleep screen
- **SC-003**: During an API outage of up to 5 minutes, shoppers see no error state — the QR display continues rotating using the cached token
- **SC-004**: The sleep screen achieves a contrast ratio of at least 21:1 (WCAG 2.1 AA) for all visible text
- **SC-005**: All existing kiosk tests from spec 006 continue to pass after this feature is implemented
- **SC-006**: Tests confirm all timers and event listeners are removed on component destroy — no memory leaks

---

## Clarifications

### Session 2026-05-27

- Q: When the API reconnects after an outage and the cached token has already expired, what should happen? → A: Continue displaying the stale cached QR with no shopper-visible change; attempt a silent refresh on the next rotation tick.
- Q: When `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=0`, should the kiosk never sleep or sleep immediately? → A: `0` disables sleep entirely — the kiosk never enters sleep mode.
- Q: If the sleep screen is touched while a token fetch is already in-flight, should the wake fetch be deduplicated or run concurrently? → A: Deduplicate — reuse the in-flight fetch result; do not start a second request.
- Q: How is the connectivity indicator visible to staff but not disruptive to shoppers? → A: The green dot from spec 006 is reused; a new `PUBLIC_KIOSK_INDICATOR_MODE` env var controls whether it is always visible (`permanent`) or revealed only on a corner touch (`touch`).
- Q: Should sleep/wake transitions and API fallback events be logged for observability? → A: Yes — structured JSON `console` output only (no new server-side sink); capturable by a kiosk management system via remote DevTools or log forwarding.

---

## Assumptions

- The kiosk runs in a browser environment with touch event and `visibilitychange` API support
- `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS` is configurable at deploy time; the default of 600 seconds is appropriate for airport environments
- The cached token URL is stored in memory only — it is not persisted across page refreshes
- OS-level device sleep recovery is not handled; only browser `visibilitychange` events are in scope
- `PUBLIC_KIOSK_FIXED_QR` is a development-only flag and will never be `true` in production
- The "Touch to start" translations for all 10 supported languages will be added to the existing language catalogue as part of this feature
- All spec 006 components (`KioskDisplay`, `KioskSubtitle`, `KioskQrCode`, `+page.svelte`) are in place and passing tests
