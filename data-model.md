# Data Model: Form Scan

**Feature**: 003-form-scan  
**Phase**: 1 — Design  
**Date**: 2026-05-17 (updated from 2026-05-15 — revised for RTU UI architecture)

---

## Entities

### 1. Scan Record

Represents one scan attempt — whether successful or failed. Written to the `scans` table after
every capture attempt.

| Field | Type | Required | Constraints | Description |
|-------|------|----------|-------------|-------------|
| `id` | UUID | Yes | PK, generated | Internal record identifier |
| `ref` | VARCHAR(255) | Yes | Not null | Shopper's tax-free reference (from JWT) |
| `process` | VARCHAR(100) | Yes | Not null | Process identifier — `"form-scan"` |
| `outcome` | VARCHAR(20) | Yes | CHECK IN (`"success"`, `"failure"`) | Result of the scan attempt |
| `failure_reason` | VARCHAR(100) | No | Null on success | Reason code for failure — see Failure Reasons below |
| `blob_url` | TEXT | No | Null on failure | Internal Azure Blob URL — not publicly accessible |
| `timestamp` | TIMESTAMPTZ | Yes | Default `NOW()` | When the scan occurred (ISO 8601 UTC) |
| `created_at` | TIMESTAMPTZ | Yes | Default `NOW()` | Row creation time |

**Retention**: Records are retained for 90 days, then deleted automatically (policy enforced by a
scheduled job — outside scope of this iteration).

**Indexes**:
- `idx_scans_ref` on `ref` — enables fast lookup of all scans for a given shopper reference
- `idx_scans_timestamp` on `timestamp` — enables time-range queries for operational reporting

---

### 2. Blob Image

Stored in Azure Blob Storage. Not a database row — represented here for the data model.

| Field | Type | Description |
|-------|------|-------------|
| `blobName` | STRING | `{ref}_{unix_timestamp}.jpg` — e.g. `TF-000123_1716825600.jpg` |
| `container` | STRING | `dev` \| `test` \| `prod` — set by `AZURE_BLOB_CONTAINER` env var |
| `contentType` | STRING | `image/jpeg` |
| `access` | PRIVATE | Not publicly accessible; internal Azure URL stored in `scans.blob_url` |
| `retention` | 90 days | Blobs deleted after 90 days by Azure lifecycle management policy |

---

### 3. JWT Payload (read-only, from existing `jwt.service.ts`)

The scan page receives a pre-verified JWT. The `ref` and `process` claims are extracted from it.

| Claim | Type | Description |
|-------|------|-------------|
| `ref` | STRING | Shopper's tax-free reference (e.g. `"TF-000123"`) |
| `process` | STRING | Process identifier — must be `"form-scan"` for this route |
| `iat` | NUMBER | Issued-at (Unix timestamp) |
| `exp` | NUMBER | Expiry (Unix timestamp) — enforced by the layout guard |

### 4. Page Load Data (SvelteKit `+page.server.ts` return)

The server load function enriches the JWT data with a duplicate-scan flag before the page renders.

| Field | Type | Source | Description |
|-------|------|--------|-------------|
| `token` | STRING | URL `?t=` param | Raw JWT string, forwarded to the upload API call |
| `payload` | OBJECT | Decoded JWT | `{ ref, process }` claims |
| `language` | OBJECT | `LANGUAGES` lookup | `{ code, label, dir }` — the shopper's selected language |
| `alreadyScanned` | BOOLEAN | DB query | `true` if a `success` record exists for this `ref` |

---

## Scan Error Types

Error types dispatched by `FormScanner.svelte` and consumed by `ScanError.svelte`.
Scanner guidance messages (low light, blur, distance, skew) are handled **internally** by the
RTU UI — they are not dispatched as component events.

| Type | Recoverable | Cause | User action |
|------|-------------|-------|-------------|
| `permission` | true | Camera permission denied by browser | Retry button shown |
| `unsupported` | false | Browser does not support camera APIs | No retry |
| `no-camera` | false | No camera device found on the device | No retry |
| `license` | false | Scanning license invalid or expired | No retry |
| `engine-error` | false | WASM engine failed to load | No retry |
| `unknown` | true | Unexpected scanner error | Retry button shown |
| `upload` | true | HTTP upload failed (timeout, server error) | Retry button shown |

> **Note**: `upload` is not dispatched by `FormScanner.svelte` — it is set directly in
> `+page.svelte` when the `fetch()` to `/api/scan/upload` fails.

---

## Failure Reasons (scans table)

Failure reason codes stored in `scans.failure_reason` for audit records:

| Code | Description |
|------|-------------|
| `"upload_error"` | Backend upload failed (network, server, or timeout error) |
| `"permission"` | Camera permission denied |
| `"unsupported"` | Browser does not support camera scanning |
| `"no-camera"` | No camera device found |
| `"license"` | Scanning license invalid or expired |
| `"engine-error"` | WASM scanning engine failed to load |
| `"unknown"` | Unexpected scanner error |

> The RTU UI handles document quality detection (blur, skew, low light) internally. These are not
> failure outcomes — they are real-time guidance states that resolve when the shopper repositions.

---

## Message Keys (i18n)

Managed in `packages/frontend/src/lib/i18n/messages.ts`. All scanner guidance strings are managed
by the RTU UI via `localization.ts` and are **not** in `messages.ts`. Only page-level UI strings
(error screens, success screen, upload overlay, already-scanned screen) use `MessageKey`.

**Success messages**:

| Key | English text |
|-----|-------------|
| `success.title` | Form scanned successfully |
| `success.next_steps` | Open the Planet shopper portal to complete your tax refund. |
| `success.cta` | Open Shopper Portal |

**Error messages** (shown in `ScanError.svelte`):

| Key | English text |
|-----|-------------|
| `error.title` | Something went wrong |
| `error.retry` | Try again |
| `error.permission` | Camera access is needed to scan your form. Please enable it in your browser settings. |
| `error.unsupported` | Your browser doesn't support camera scanning. Please try opening this page in Safari. |
| `error.no-camera` | No camera was found on your device. |
| `error.license` | Scanning is temporarily unavailable. Please try again later. |
| `error.unknown` | We were unable to start the scanner. Please try again. |
| `error.upload` | We were unable to upload your scan. Please try again. |
| `error.engine-error` | Scanning is currently unavailable. Please try again later. |

**Upload overlay message**:

| Key | English text |
|-----|-------------|
| `upload.loading` | Uploading… |

**Already-scanned screen messages**:

| Key | English text |
|-----|-------------|
| `already_scanned.title` | Form already scanned |
| `already_scanned.message` | This form has already been scanned successfully. |

**Total**: 15 MessageKey values, all required for English baseline. Other languages: machine-translated placeholders until professional translations are sourced.

---

## State Machine — Process Page (`+page.svelte`)

```
[alreadyScanned=true] ──→ ScanAlreadyScanned (terminal)

[alreadyScanned=false]:
  scanning ──→ uploading ──→ success (terminal, history.replaceState called)
      │              │
      └──── error ←──┘
              │
    [recoverable] → retry → scanning
    [non-recoverable] → terminal (no retry)
```

**States**:
| State | Description |
|-------|-------------|
| `scanning` | Camera view active; `FormScanner` mounted (also shown during RTU UI overlay) |
| `uploading` | Image captured; upload in progress; upload overlay shown over `FormScanner` |
| `success` | Upload complete; `ScanSuccess` rendered; `history.replaceState` called |
| `error` | Scanner or upload error; `ScanError` rendered with optional retry |

---

## Database Schema (SQL)

```sql
CREATE TABLE IF NOT EXISTS scans (
  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  ref            VARCHAR(255) NOT NULL,
  process        VARCHAR(100) NOT NULL,
  outcome        VARCHAR(20)  NOT NULL CHECK (outcome IN ('success', 'failure')),
  failure_reason VARCHAR(100) NULL,
  blob_url       TEXT         NULL,
  timestamp      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_scans_ref       ON scans(ref);
CREATE INDEX IF NOT EXISTS idx_scans_timestamp ON scans(timestamp);
```

Migration file: `packages/api/src/db/migrations/001_create_scans_table.sql`

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename   TEXT        PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

Migration runner: `packages/api/src/db/migrate.ts`
