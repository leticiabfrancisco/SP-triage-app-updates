# Data Model: Project Foundation & Shared Infrastructure

**Feature**: 001-tax-free-shopper-platform  
**Phase**: 1 — Design  
**Date**: 2026-05-13

> This iteration has no persistent database. The data model describes the in-flight data
> structures passed between the QR generation API, JWT tokens, and frontend pages.

---

## Entities

### 1. QrPayload (JWT token body)

The signed data structure embedded in every QR code URL. All fields are validated at generation
time and re-validated at verification time. No field may be added or removed without a new process
type entry and a corresponding schema update.

```typescript
// Base — required for all process types
interface BasePayload {
  process: ProcessType;   // string enum — determines which extra fields are required
  ref:     string;        // unique form or claim reference (e.g. "TF-000123")
  exp:     number;        // Unix timestamp — token is rejected after this time
  iat?:    number;        // issued-at timestamp (set automatically by jsonwebtoken)
}

// Process: form-scan
interface FormScanPayload extends BasePayload {
  process: 'form-scan';
  ref:     string;        // form_id — the Tax Free form being scanned
}

// Process: kiosk-verification
interface KioskPayload extends BasePayload {
  process:        'kiosk-verification';
  ref:            string;  // claim reference associated with this kiosk session
  airport:        string;  // IATA airport code (e.g. "LHR")
  location:       string;  // human-readable terminal / zone (e.g. "Terminal 5")
  kiosk_id:       string;  // kiosk identifier (e.g. "K-007")
  qr_instance_id: string;  // UUID — unique per printed QR code instance
}

type ProcessType = 'form-scan' | 'kiosk-verification';
type QrPayload   = FormScanPayload | KioskPayload;
```

**Validation rules**:
- `process` MUST be one of the defined `ProcessType` values.
- `ref` MUST be a non-empty string.
- `exp` MUST be a future Unix timestamp at generation time.
- `kiosk-verification` tokens MUST include all four kiosk-specific fields; any absent field
  produces a 400 response.
- `qr_instance_id` MUST conform to UUID v4 format.

---

### 2. QrGenerateRequest (API request body)

The body sent by Planet's internal systems to `POST /api/qr/generate`.

```typescript
// form-scan request
interface FormScanRequest {
  process: 'form-scan';
  form_id: string;         // mapped to payload `ref`
  expiry:  string;         // ISO 8601 date/datetime or duration string (e.g. "30d")
}

// kiosk-verification request
interface KioskRequest {
  process:        'kiosk-verification';
  ref:            string;
  airport:        string;
  location:       string;
  kiosk_id:       string;
  qr_instance_id: string;
  expiry:         string;
}

type QrGenerateRequest = FormScanRequest | KioskRequest;
```

**Validation rules**:
- `expiry` MUST resolve to a future datetime; past dates produce a 400 response.
- All string fields MUST be non-empty.

---

### 3. QrGenerateResponse

The success response body from `POST /api/qr/generate`.

```typescript
interface QrGenerateResponse {
  url: string;  // fully-formed URL with JWT token as query param `t`
                // e.g. "https://shopper.planet.com/?t=eyJhbGci..."
}
```

---

### 4. ConsentPreference (browser storage)

The shopper's cookie consent decision stored client-side.

```typescript
type ConsentValue = 'accepted' | 'declined';

// Stored in localStorage:
// Key:   'planet_cookie_consent'
// Value: ConsentValue string
```

**State transitions**:
```
[not set] → (user accepts)  → 'accepted'
[not set] → (user declines) → 'declined'
'accepted' | 'declined'     → (no further transition in this iteration)
```

---

## Relationships

```
QrGenerateRequest
  └─ validated and transformed by jwt.service.ts
       └─ produces QrPayload (embedded as JWT)
            └─ embedded in QrGenerateResponse.url (?t= param)
                 └─ decoded by frontend validate.ts
                      └─ verified server-side by Fastify route middleware
```

---

## Non-Persistent State (Frontend Session)

| State | Storage | Scope | Values |
|-------|---------|-------|--------|
| Cookie consent | `localStorage` | Cross-session (same origin) | `"accepted"` / `"declined"` |
| Decoded JWT payload | Svelte component store / page data | Page lifetime | `QrPayload` fields |
| Active language | N/A (iteration 1 — en only) | N/A | N/A |
