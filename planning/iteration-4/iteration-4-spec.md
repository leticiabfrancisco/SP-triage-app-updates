# Spec: Tax Free Shopper — Iteration 4a: Kiosk Display Core

## Overview

This iteration delivers the core kiosk display — the screen that runs in a browser at Planet airport locations showing a rotating signed QR code. It covers the API endpoint that generates kiosk tokens, the kiosk route with parameter validation, and the main display component with QR rotation, countdown timer, and rotating language subtitle. Sleep mode and offline resilience are deferred to Iteration 4b.

## Goals

- Expose `GET /api/kiosk/token` to generate a signed kiosk JWT
- Validate kiosk URL parameters (airport, location, kiosk_id) on page load
- Display a rotating signed QR code that refreshes every X seconds
- Size the QR code to fill the screen appropriately on any display size
- Fade the QR code on each rotation
- Show a numeric countdown timer
- Show "Scan to start your tax refund" rotating through all 10 languages with fade transitions
- Show Planet logo and a subtle connectivity indicator
- Suppress cookie consent banner and GDPR footer on the kiosk route
- All unit and integration tests pass

## Non-Goals

- No sleep mode — that is iteration 4b
- No visibility change handling — that is iteration 4b
- No offline cached JWT fallback — that is iteration 4b
- No fixed QR mode — that is iteration 4b
- No proof of presence recording — that is iteration 5
- No analytics — that is iteration 6

---

## How the Kiosk Works

- The kiosk page is loaded once at setup: `/kiosk?airport=LHR&location=Terminal5&kiosk_id=K-007`
- On load, the server validates all three URL parameters — redirects to `/error` if any are missing or empty
- The page immediately fetches a signed JWT from `GET /api/kiosk/token`
- A QR code is generated in the browser from the returned URL using the `qrcode` npm package
- A countdown timer counts down from X seconds; on zero the QR fades out, a new token is fetched, and the new QR fades in
- A subtitle rotates through 10 languages every 3 seconds with a fade transition — independent of the QR rotation
- The rotation interval is controlled by `KIOSK_ROTATION_SECONDS` on the API (default 20 seconds)

---

## User Stories

### US-01: Kiosk Parameter Validation

**As a** kiosk administrator setting up a new kiosk,
**I want** the page to validate its configuration parameters on load,
**So that** a misconfigured kiosk shows a clear error rather than a broken screen.

**Acceptance Criteria:**
- The kiosk page reads `airport`, `location`, and `kiosk_id` from URL search parameters
- If any parameter is missing or empty, the page server-side redirects to `/error`
- Valid parameters are returned from `+page.server.ts` and available to the page component
- Parameters are validated once on page load — not re-validated on each poll

---

### US-02: Kiosk Token API

**As a** kiosk display page polling for a fresh QR code,
**I want** to call an API endpoint that returns a signed JWT encoded as a shopper URL,
**So that** the QR code always contains a fresh, valid, tamper-proof token.

**Acceptance Criteria:**
- `GET /api/kiosk/token?airport=LHR&location=Terminal5&kiosk_id=K-007` returns `200`
- Response contains `url` (full shopper URL with signed JWT) and `expiresIn` (seconds)
- The JWT payload contains: `process: 'kiosk-verification'`, `airport`, `location`, `kiosk_id`, `qr_instance_id` (unique UUID per request)
- The JWT expiry matches `KIOSK_ROTATION_SECONDS`
- Missing or empty parameters return `400`
- The endpoint does not require an API key — it is not publicly sensitive as tokens are short-lived

---

### US-03: QR Code Display and Rotation

**As a** shopper at the airport kiosk,
**I want** to see a clearly visible, always-fresh QR code I can scan with my phone,
**So that** I can start my tax-free process quickly.

**Acceptance Criteria:**
- A QR code is displayed immediately on page load
- The QR code is generated using the `qrcode` npm package (`QRCode.toDataURL`)
- QR code size is `60vh` constrained by `60vw` — scales correctly on any screen size
- QR code colours: `dark: #000000`, `light: #FFFFFF`, margin: `2`
- A numeric countdown timer shows seconds remaining (e.g. "18s")
- On countdown reaching zero: QR fades out (400ms), new token fetched, new QR generated, QR fades in (400ms)
- Countdown resets to full interval after each rotation
- If the token fetch fails, a "Starting up…" message is shown and the fetch is retried every 5 seconds

---

### US-04: Rotating Language Subtitle

**As an** international shopper at the kiosk,
**I want** to see the scanning instruction in my language,
**So that** I understand what the QR code is for without interacting with the screen.

**Acceptance Criteria:**
- A subtitle is displayed below the countdown: "Scan to start your tax refund"
- The subtitle rotates through all 10 supported languages every 3 seconds
- Each rotation uses a fade-out (300ms) then fade-in (300ms) transition
- Arabic subtitle is right-aligned (`dir="rtl"`)
- The subtitle rotation runs independently of the QR rotation — separate timers
- The subtitle language array is defined in `kioskLanguages.ts` and easily extensible

---

### US-05: Layout Suppression on Kiosk Route

**As a** kiosk display page,
**I want** the cookie consent banner and GDPR footer to be hidden,
**So that** the kiosk screen is clean and uncluttered for display use.

**Acceptance Criteria:**
- The root layout detects the kiosk route via a `data.isKiosk` flag from `+page.server.ts`
- Cookie consent banner is not rendered when `data.isKiosk` is `true`
- GDPR footer is not rendered when `data.isKiosk` is `true`
- All other shopper-facing routes are unaffected

---

## Constraints

- Builds on Iterations 1, 2, 3
- Kiosk page lives at `/kiosk` — separate from `[lang]/[process]` shopper flow
- QR code generated client-side using `qrcode` npm package
- No Scanbot SDK on the kiosk page
- Rotation interval from `KIOSK_ROTATION_SECONDS` API env var (default 20)
- Supported display browsers: Chrome latest 2 versions (desktop kiosk mode)
- All timers cleaned up on component destroy

---

## Review & Acceptance Checklist

- [ ] `/kiosk` redirects to `/error` when any param is missing or empty
- [ ] `GET /api/kiosk/token` returns `200` with `url` and `expiresIn`
- [ ] JWT payload contains all required kiosk fields
- [ ] `qr_instance_id` is a unique UUID per request
- [ ] Missing params return `400`
- [ ] QR code displayed immediately on load
- [ ] QR code sized at `60vh` constrained by `60vw`
- [ ] QR fades out and in on each rotation (400ms)
- [ ] Countdown counts down and resets correctly
- [ ] Token fetch failure shows "Starting up…" and retries every 5 seconds
- [ ] Subtitle rotates through all 10 languages with fade (300ms)
- [ ] Arabic subtitle right-aligned
- [ ] Subtitle rotation independent of QR rotation
- [ ] Cookie consent and GDPR footer suppressed on kiosk route
- [ ] Planet logo displayed
- [ ] Connectivity dot shown (green = online)
- [ ] All timers cleaned up on destroy
- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] All previous iteration tests continue to pass
