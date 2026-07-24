# Spec: Tax Free Shopper — Iteration 5: Kiosk Shopper Flow

## Overview

This iteration delivers the shopper-side experience triggered when a shopper scans the rotating kiosk QR code with their phone. The JWT in the QR code is validated, proof of presence is recorded server-side before the shopper reaches language selection, and after language selection the shopper is shown a generic next steps page with a link to the Planet shopper portal. The portal link carries UTM parameters encoding the airport and kiosk ID for analytics attribution.

## Goals

- Record proof of presence in the database when a shopper scans a kiosk QR code
- Recording happens server-side in the root `+page.server.ts` before language selection
- Recording is awaited with a 500ms timeout — never blocks the shopper beyond that
- Recording failures are logged but never surfaced to the shopper
- Deliver a next steps page for the `kiosk-verification` process
- Portal link carries UTM parameters (source, medium, campaign, content)
- All new strings localised for all 10 supported languages
- All unit and integration tests pass

## Non-Goals

- No airport-specific content on the next steps page — generic only
- No hard enforcement of proof of presence for portal access — that is a future iteration
- No analytics event tracking — that is iteration 6
- No second-scan security — that is a future iteration

---

## How the Kiosk Shopper Flow Works

```
Shopper scans kiosk QR code
  → /?t={jwt}  (root page.server.ts)
      → JWT validated
      → process === 'kiosk-verification' → proof of presence recorded (awaited, 500ms timeout)
      → redirect to /select-language?t={jwt}
  → Language selection (Iteration 2 — unchanged)
  → /{lang}/kiosk-verification?t={jwt}
      → Process route guard validates JWT (Iteration 2 — unchanged)
      → KioskNextSteps page shown
          → "You're all set" message
          → Portal button with UTM parameters
```

---

## User Stories

### US-01: Proof of Presence Recording

**As a** system tracking shopper airport visits,
**I want** a proof of presence record to be created when a shopper scans a kiosk QR code,
**So that** there is an auditable log of kiosk interactions for analytics and future enforcement.

**Acceptance Criteria:**
- Proof of presence recording is triggered in `+page.server.ts` when `payload.process === 'kiosk-verification'`
- The record is awaited using `Promise.race` with a 500ms timeout
- If the DB write completes within 500ms, the record is stored before the shopper proceeds
- If the DB write times out or fails, the error is logged server-side and the shopper proceeds normally — no error shown
- The proof of presence record contains:
  - `airport` — from JWT payload
  - `kiosk_id` — from JWT payload
  - `location` — from JWT payload
  - `qr_instance_id` — from JWT payload
  - `timestamp` — ISO 8601 UTC (server time, not client time)
- The record does not contain any individual shopper identity
- Multiple shoppers scanning the same QR instance create multiple records with the same `qr_instance_id`

---

### US-02: Kiosk Next Steps Page

**As a** shopper who has scanned a kiosk QR code and selected their language,
**I want** to see a clear, friendly page explaining what to do next,
**So that** I know how to proceed with my tax refund using the Planet shopper portal.

**Acceptance Criteria:**
- The next steps page is shown for the `kiosk-verification` process after language selection
- The page displays:
  - The Planet logo
  - A confirmation icon (checkmark)
  - A heading: "You're all set"
  - Body text: "Open the Planet shopper portal to track your refund, add your card details, and check your refund status."
  - A clearly visible "Open Shopper Portal" button
- The page is generic — no airport name, kiosk ID, or location shown to the shopper
- The page is shown in the shopper's selected language
- The page is WCAG 2.1 AA compliant
- The page uses the Planet black and white minimalist style
- The page is mobile-first and responsive

---

### US-03: Portal Link with UTM Parameters

**As a** Planet analytics team member,
**I want** the portal link from the kiosk next steps page to carry UTM parameters,
**So that** I can attribute portal sessions back to the specific kiosk and airport in analytics.

**Acceptance Criteria:**
- The portal link is constructed with the following UTM parameters:
  - `utm_source=kiosk`
  - `utm_medium=qr`
  - `utm_campaign=airport`
  - `utm_content={airport}-{kiosk_id}` (e.g. `LHR-K-007`)
- The `airport` and `kiosk_id` values are read from the decoded JWT payload
- The portal base URL is read from environment variable `PUBLIC_PORTAL_URL`
- The full link example: `https://portal.planet.com?utm_source=kiosk&utm_medium=qr&utm_campaign=airport&utm_content=LHR-K-007`
- The link opens in the same tab on mobile
- The link is accessible — the button has a descriptive `aria-label`

---

## Database Schema — New Table

### `proof_of_presence` table

```sql
CREATE TABLE proof_of_presence (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  airport        VARCHAR(20) NOT NULL,
  kiosk_id       VARCHAR(100) NOT NULL,
  location       VARCHAR(255) NOT NULL,
  qr_instance_id UUID NOT NULL,
  timestamp      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pop_airport ON proof_of_presence(airport);
CREATE INDEX idx_pop_kiosk_id ON proof_of_presence(kiosk_id);
CREATE INDEX idx_pop_qr_instance_id ON proof_of_presence(qr_instance_id);
CREATE INDEX idx_pop_timestamp ON proof_of_presence(timestamp);
```

---

## Localisation — New Strings

| Key | English |
|---|---|
| `kiosk.success.heading` | You're all set |
| `kiosk.success.body` | Open the Planet shopper portal to track your refund, add your card details, and check your refund status. |
| `kiosk.success.cta` | Open Shopper Portal |

All 3 strings must be provided for all 10 supported languages. Placeholder translations acceptable with `// TODO: professional translation` comments.

---

## Constraints

- Builds on Iterations 1, 2, 3, 3b, 4a, and 4b
- Root `+page.server.ts` modified — proof of presence logic added for `kiosk-verification` only
- New `KioskNextSteps.svelte` component added
- New `proof_of_presence.service.ts` added to the API
- New database migration `003_create_proof_of_presence.sql`
- New API endpoint `POST /api/presence/record` called server-side from SvelteKit load function
- The `[lang]/[process]/+page.svelte` shell already routes by process — it gains a `kiosk-verification` branch
- Proof of presence API call uses internal service auth (not the shopper JWT) — the JWT is used to extract payload only

---

## Review & Acceptance Checklist

- [ ] Root `+page.server.ts` records proof of presence for `kiosk-verification` tokens only
- [ ] Recording awaited with 500ms timeout via `Promise.race`
- [ ] Timeout/failure logged server-side — shopper never blocked or shown error
- [ ] Proof of presence record contains airport, kiosk_id, location, qr_instance_id, timestamp
- [ ] No individual shopper identity in the record
- [ ] `proof_of_presence` table created with correct indexes
- [ ] Kiosk next steps page shown for `kiosk-verification` process after language selection
- [ ] Page shows Planet logo, checkmark, heading, body, and portal button
- [ ] No location-specific content on the page
- [ ] Portal link includes all 4 UTM parameters
- [ ] `utm_content` combines airport and kiosk_id correctly
- [ ] Portal base URL from `PUBLIC_PORTAL_URL` env var
- [ ] All copy in shopper's selected language
- [ ] WCAG 2.1 AA compliant
- [ ] All new strings localised for all 10 languages
- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] All previous iteration tests continue to pass
