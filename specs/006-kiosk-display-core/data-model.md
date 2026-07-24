# Data Model: Kiosk Display Core

**Feature**: `006-kiosk-display-core`
**Date**: 2026-05-25

---

## Overview

This feature introduces no new database tables. All state is either short-lived JWT-encoded data or ephemeral client-side UI state. The data model covers the JWT payload structure, the API response contract, and the frontend runtime entities used by the kiosk display components.

---

## Entity 1: KioskPayload (JWT Claims)

**What it represents**: The claims embedded in the signed JWT that is encoded into each kiosk QR code. Already defined in `packages/api/src/types/payload.ts` — no changes to the existing type are needed.

**Source**: `packages/api/src/types/payload.ts` → `KioskPayload`

| Field | Type | Required | Description |
|---|---|---|---|
| `process` | `'kiosk-verification'` | Yes | Fixed discriminant identifying this as a kiosk token |
| `ref` | `string` | Yes | Set to the value of `kiosk_id` (the primary reference for the device) |
| `airport` | `string` | Yes | Airport identifier as supplied in the query parameter |
| `location` | `string` | Yes | Terminal/zone identifier as supplied in the query parameter |
| `kiosk_id` | `string` | Yes | Physical device identifier as supplied in the query parameter |
| `qr_instance_id` | `string` | Yes | UUID v4 generated per token request; guarantees QR codes are unique |
| `iat` | `number` | Auto | Unix timestamp (seconds) — set by jsonwebtoken on signing |
| `exp` | `number` | Yes | Unix timestamp (seconds) — set to `now + KIOSK_ROTATION_SECONDS` |

**Validation rules**:
- `airport`, `location`, `kiosk_id` must be non-empty strings (validated at the endpoint boundary).
- `qr_instance_id` is generated server-side using `crypto.randomUUID()` — caller never supplies it.
- `exp` must be in the future when the token is verified (enforced by jsonwebtoken).

**State transitions**: Tokens are created, returned in a URL, and then expire. No update or delete lifecycle.

---

## Entity 2: KioskTokenResponse (API Response)

**What it represents**: The JSON body returned by `GET /api/kiosk/token` to the kiosk display page.

| Field | Type | Description |
|---|---|---|
| `url` | `string` | Full shopper URL: `${SHOPPER_BASE_URL}/en/kiosk-verification?t=<jwt>` |
| `expiresIn` | `number` | Seconds until the JWT expires; equals `KIOSK_ROTATION_SECONDS` |

**Usage**: The kiosk frontend uses `url` as the QR code content and `expiresIn` to seed the countdown timer.

---

## Entity 3: KioskConfig (Frontend — Route Parameter Bag)

**What it represents**: The three validated URL parameters passed from `+page.server.ts` to the kiosk page component. Immutable for the lifetime of the page session.

| Field | Type | Source |
|---|---|---|
| `airport` | `string` | `url.searchParams.get('airport')` — validated non-empty on server load |
| `location` | `string` | `url.searchParams.get('location')` — validated non-empty on server load |
| `kiosk_id` | `string` | `url.searchParams.get('kiosk_id')` — validated non-empty on server load |

**Validation**: Any missing or empty value triggers a server-side `redirect(302, '/error')` before the page renders. Never null when the component receives it.

---

## Entity 4: KioskLanguageEntry (Frontend — Subtitle Display)

**What it represents**: A single entry in the rotating subtitle array. Each entry pairs a language direction with the phrase "Scan to start your tax refund" in that language.

| Field | Type | Description |
|---|---|---|
| `code` | `string` | BCP-47 language code (e.g., `'ar'`, `'zh-Hans'`) |
| `label` | `string` | Human-readable language name (e.g., `'العربية'`) |
| `dir` | `'ltr' \| 'rtl'` | Text direction; drives `dir` attribute on subtitle element |
| `text` | `string` | Translated phrase "Scan to start your tax refund" |

**Lifecycle**: Defined as a static constant array in `kioskLanguages.ts`; read-only at runtime. The subtitle component cycles through the array index with wrap-around.

**Array length**: Exactly 10 entries, one per language in the existing `LANGUAGES` catalogue (same order: `en → zh-Hans → zh-Hant → ko → ar → pt → es → hi → fr → ja`).

---

## Entity 5: KioskRotationState (Frontend — Ephemeral UI State)

**What it represents**: The reactive client-side state driving the QR rotation cycle in `KioskDisplay.svelte`. Never persisted or transmitted.

| Field | Type | Description |
|---|---|---|
| `qrSrc` | `string \| null` | Base64 PNG data URL of the current QR code; `null` while loading |
| `countdown` | `number` | Seconds remaining until the next rotation |
| `fading` | `boolean` | Whether the QR fade-out animation is in progress |
| `error` | `boolean` | Whether the last token fetch or QR generation attempt failed |

**State transitions**:
```
null (initial)
  → fetch token → generate QR → qrSrc = dataURL, countdown = expiresIn, error = false
  → countdown ticks down every 1 s
  → countdown = 0 → fading = true → fetch new token → generate QR → fading = false, reset countdown
  → fetch fails at any point → error = true, qrSrc = null, retry in 5 s
```

---

## Relationships

```
KioskConfig ──(embedded in request)──► GET /api/kiosk/token
                                              │
                                              ▼
                                    KioskPayload (signed as JWT)
                                              │
                                    (encoded in URL field)
                                              │
                                              ▼
                                    KioskTokenResponse
                                              │
                                    (url → QR code content)
                                    (expiresIn → seed countdown)
                                              │
                                              ▼
                                    KioskRotationState (client)
                                              │
                                    (index cycling)
                                              │
                                              ▼
                                    KioskLanguageEntry[] (subtitle)
```

---

## Environment Variables (Runtime Configuration)

| Variable | Type | Default | Used By |
|---|---|---|---|
| `KIOSK_ROTATION_SECONDS` | integer | `20` | API: sets JWT `exp`; API: sets `expiresIn` response field |
| `SHOPPER_BASE_URL` | string | `https://shopper.planet.com` | API: base URL for kiosk QR code URL |
| `JWT_SECRET` | string | — (required) | API: JWT signing; Frontend layout: JWT verification |
