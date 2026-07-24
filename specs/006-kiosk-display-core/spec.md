# Feature Specification: Kiosk Display Core

**Feature Branch**: `006-kiosk-display-core`
**Created**: 2026-05-25
**Status**: Draft

## Overview

This feature delivers the core kiosk display — a browser-based screen installed at Planet airport locations that shows a rotating signed QR code. It covers the server-side token generation endpoint, URL parameter validation on page load, the main display with QR rotation and countdown timer, a multilingual subtitle that rotates through all 10 supported languages, and suppression of the cookie consent banner and GDPR footer on the kiosk route. Sleep mode and offline resilience are deferred.

## Clarifications

### Session 2026-05-25

- Q: What URL pattern does the kiosk token encode in the QR code? → A: `/{lang}/{process}?t=...` using `en` as default language and `kiosk-verification` as process slug (e.g., `/en/kiosk-verification?t=abc`)
- Q: Should the endpoint validate kiosk identifiers against a registry or accept any non-empty value? → A: Accept any non-empty string — validation is presence and non-emptiness only; no format check, no registry
- Q: When the token endpoint returns an HTTP error (e.g., 500), how should the kiosk respond? → A: Treat all failures identically — show "Starting up…" and retry every 5 seconds regardless of whether it is a network error or a non-200 HTTP response
- Q: If QR code generation fails (e.g., encoding error), what should the kiosk display? → A: Treat it identically to a fetch failure — show "Starting up…" and retry on the next 5-second interval
- Q: Which languages should the kiosk subtitle cycle through, and in what order? → A: The same 10 languages already defined in the frontend i18n catalogue, in their existing defined order

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — QR Code Display and Rotation (Priority: P1)

A shopper approaches the kiosk at the airport and sees a large QR code filling most of the screen. A countdown timer shows how many seconds remain before the code refreshes. When the timer reaches zero the QR fades out, a new code appears, and the countdown resets. If the backend cannot be reached at any point, a "Starting up…" message appears and the kiosk keeps retrying silently until a fresh code is available.

**Why this priority**: The QR code is the entire purpose of the kiosk — without it the device provides no value.

**Independent Test**: A browser pointed at `/kiosk?airport=LHR&location=Terminal5&kiosk_id=K-007` should immediately display a QR code and a live countdown, then rotate to a new code when the countdown reaches zero.

**Acceptance Scenarios**:

1. **Given** the kiosk page has loaded with valid parameters, **When** the page is first displayed, **Then** a QR code appears within 2 seconds and a countdown timer begins.
2. **Given** a QR code is displayed and the countdown is running, **When** the countdown reaches zero, **Then** the QR fades out (400 ms), a new QR fades in (400 ms), and the countdown resets to the full interval.
3. **Given** the token endpoint is unreachable, **When** the page loads or a rotation is attempted, **Then** a "Starting up…" message is shown and the kiosk retries every 5 seconds until successful.
4. **Given** a QR code is displayed, **When** a shopper scans it with their phone, **Then** they are taken to the shopper flow with all required kiosk context embedded in the link.

---

### User Story 2 — Kiosk Parameter Validation (Priority: P2)

A kiosk administrator opens the kiosk URL in the browser. If the URL is missing the airport code, location, or kiosk identifier, the page must redirect to a clear error screen rather than showing a broken or ambiguous display.

**Why this priority**: A misconfigured kiosk is non-functional and the operator needs an immediate, unambiguous signal.

**Independent Test**: Navigate to `/kiosk` without any query parameters — the browser should end up on the error page.

**Acceptance Scenarios**:

1. **Given** the kiosk URL contains all three required parameters with non-empty values, **When** the page loads, **Then** the kiosk displays normally.
2. **Given** the kiosk URL is missing one or more required parameters, **When** the page loads, **Then** the server redirects to `/error` before any content is rendered.
3. **Given** a required parameter is present but empty (e.g., `kiosk_id=`), **When** the page loads, **Then** the server redirects to `/error`.

---

### User Story 3 — Rotating Language Subtitle (Priority: P3)

An international shopper who does not read English approaches the kiosk. The subtitle "Scan to start your tax refund" rotates through all 10 supported languages every few seconds with a smooth fade, so each shopper is likely to see the instruction in a language they understand.

**Why this priority**: Improves accessibility and self-service rate for non-English speakers; does not block core functionality.

**Independent Test**: With the kiosk page loaded, observe the subtitle for 30 seconds — it should cycle through at least 5 different languages, each appearing with a fade transition. Arabic text should appear right-aligned.

**Acceptance Scenarios**:

1. **Given** the kiosk page is displayed, **When** 3 seconds elapse, **Then** the subtitle fades out (300 ms) and a new language fades in (300 ms).
2. **Given** the subtitle is rotating, **When** all 10 languages have been shown, **Then** the cycle repeats from the beginning.
3. **Given** the Arabic subtitle is displayed, **When** it is visible, **Then** the text is right-aligned.
4. **Given** a QR rotation occurs, **When** the subtitle is mid-cycle, **Then** the subtitle timer is unaffected — it continues on its own schedule.

---

### User Story 4 — Kiosk Token Endpoint (Priority: P4)

The kiosk page calls a backend endpoint to obtain a signed URL containing a short-lived token. The endpoint must accept the kiosk identifiers, return a URL the kiosk can encode as a QR code, and reject requests with incomplete parameters.

**Why this priority**: Enables the frontend to obtain fresh tokens; API contract must be stable before frontend integration.

**Independent Test**: Call `GET /api/kiosk/token?airport=LHR&location=Terminal5&kiosk_id=K-007` — expect a `200` response with a `url` and `expiresIn`. Call it without parameters — expect `400`.

**Acceptance Scenarios**:

1. **Given** all three kiosk identifiers are supplied, **When** the endpoint is called, **Then** a `200` response is returned with a `url` (shopper URL embedding a signed token) and `expiresIn` (seconds until token expiry).
2. **Given** any required parameter is missing or empty, **When** the endpoint is called, **Then** a `400` response is returned.
3. **Given** the endpoint is called twice in quick succession, **When** the responses are compared, **Then** each contains a distinct instance identifier so QR codes are unique per request.
4. **Given** a valid token is returned, **When** the token is decoded, **Then** it contains the airport, location, kiosk identifier, a unique request identifier, and the process type `kiosk-verification`.

---

### User Story 5 — Kiosk Layout Suppression (Priority: P5)

The kiosk display must be a clean, uncluttered screen. The cookie consent banner and the GDPR footer that appear on the shopper-facing routes must not appear on the kiosk route.

**Why this priority**: Low risk; does not affect core functionality but is required for a clean kiosk display.

**Independent Test**: Load the kiosk page — neither the cookie consent banner nor the GDPR footer should be visible in the rendered page.

**Acceptance Scenarios**:

1. **Given** the kiosk route is loaded, **When** the page renders, **Then** the cookie consent banner is not visible.
2. **Given** the kiosk route is loaded, **When** the page renders, **Then** the GDPR footer is not visible.
3. **Given** a non-kiosk route (e.g., the language selection page) is loaded, **When** the page renders, **Then** the cookie consent banner and GDPR footer appear as normal.

---

### Edge Cases

- What happens when the kiosk loses network connectivity mid-session? *(deferred to Iteration 4b)*
- What happens if the token endpoint returns an unexpected error status (e.g., 500)? *(resolved: treated identically to network failure — show "Starting up…", retry every 5 seconds)*
- What happens if the QR code generation itself fails (invalid URL format)? *(resolved: treated identically to a fetch failure — show "Starting up…", retry every 5 seconds)*
- What happens when all subtitle languages have been displayed and the array wraps around?
- What happens if `KIOSK_ROTATION_SECONDS` is not set in the environment?

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The kiosk page MUST read `airport`, `location`, and `kiosk_id` from URL search parameters on server-side load.
- **FR-002**: The server MUST redirect to `/error` if any of the three parameters is missing or empty.
- **FR-003**: The system MUST expose an endpoint that accepts the three kiosk identifiers and returns a signed shopper URL in the format `/en/kiosk-verification?token=...` and a token lifetime in seconds.
- **FR-004**: Each token MUST include a unique per-request identifier so that consecutive QR codes are distinct.
- **FR-005**: The token lifetime MUST be controlled by a server environment variable with a default of 20 seconds.
- **FR-006**: The endpoint MUST return `400` when any required parameter is missing or empty. Parameter values are accepted as any non-empty string — no format validation or registry lookup is performed.
- **FR-007**: The kiosk page MUST display a QR code generated from the signed URL within 2 seconds of page load.
- **FR-008**: The QR code MUST be sized to fill the display proportionally, scaled to 60% of the viewport height constrained by 60% of the viewport width.
- **FR-009**: The kiosk MUST show a numeric countdown displaying seconds remaining until the next QR rotation.
- **FR-010**: On countdown reaching zero, the QR code MUST fade out over 400 ms, a new token MUST be fetched, and the new QR MUST fade in over 400 ms.
- **FR-011**: If a token fetch fails for any reason (network error or non-200 HTTP response), or if QR code generation fails, the kiosk MUST display a "Starting up…" message and retry every 5 seconds until a QR code is successfully displayed.
- **FR-012**: A subtitle reading "Scan to start your tax refund" MUST rotate through the same 10 languages defined in the frontend i18n catalogue, in their existing defined order, every 3 seconds with a 300 ms fade-out followed by a 300 ms fade-in.
- **FR-013**: The Arabic subtitle MUST be right-aligned.
- **FR-014**: The subtitle rotation timer MUST operate independently of the QR rotation timer.
- **FR-015**: The cookie consent banner MUST NOT be rendered on the kiosk route.
- **FR-016**: The GDPR footer MUST NOT be rendered on the kiosk route.
- **FR-017**: All timers and subscriptions on the kiosk page MUST be cleaned up when the page is unmounted.
- **FR-018**: The Planet logo MUST be displayed on the kiosk screen.
- **FR-019**: A connectivity indicator MUST be shown (green when online).

### Key Entities

- **Kiosk Token**: A short-lived signed credential embedding the airport, location, kiosk identifier, a unique per-request instance ID, and the process type `kiosk-verification`. Encoded as a shopper URL following the pattern `/en/kiosk-verification?t=...` — the `en` language and `kiosk-verification` process slug are fixed for all kiosk tokens.
- **Kiosk Configuration**: The three URL parameters (`airport`, `location`, `kiosk_id`) that identify the physical device. Validated once on page load; embedded in every token request.
- **Language Subtitle Entry**: A pair of a language name and the translated phrase "Scan to start your tax refund". The collection is drawn from the same 10 languages already defined in the frontend i18n catalogue, cycled in their existing defined order.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The kiosk displays a scannable QR code within 2 seconds of page load under normal network conditions.
- **SC-002**: The QR code rotates on the configured interval with a visible fade transition; no rotation is skipped or duplicated across a 24-hour run.
- **SC-003**: The countdown timer value is accurate to within ±1 second across a full rotation cycle.
- **SC-004**: All 10 language subtitles appear within every 30-second window, each with a visible fade transition.
- **SC-005**: A misconfigured kiosk URL (missing any parameter) never reaches the display — it is redirected to the error page 100% of the time.
- **SC-006**: The kiosk route never shows the cookie consent banner or the GDPR footer in any tested scenario.
- **SC-007**: All existing test suites from previous iterations continue to pass after this feature is introduced.
- **SC-008**: When the token endpoint is unavailable, the kiosk recovers automatically within 10 seconds of the endpoint becoming available again, without any operator intervention.

---

## Assumptions

- The kiosk browser is Chrome (latest two versions) running in full-screen kiosk mode; Safari and Firefox are out of scope.
- Sleep mode, visibility-change handling, and offline cached token fallback are deferred to Iteration 4b.
- The token endpoint does not require authentication because tokens are short-lived and carry no sensitive data.
- The Planet logo asset will be verified or added during Phase 7 (T019); the kiosk page renders it from `/planet-logo.svg`.
- The kiosk subtitle draws its translations from the existing frontend i18n catalogue; no separate translation file is needed.
- `KIOSK_ROTATION_SECONDS` defaults to 20 if not set in the API environment.
- QR code colours (black on white) and margin are fixed constraints, not configurable per deployment.
- The kiosk page is accessed directly via URL; no navigation from within the shopper application leads to it.
