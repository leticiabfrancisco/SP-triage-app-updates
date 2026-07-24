# Data Model: Scanbot Exit Errors

**Feature**: 004-scanbot-exit-errors  
**Date**: 2026-05-22

---

## No Database Schema Changes

This iteration is **frontend-only**. No new PostgreSQL tables or columns are added. The existing
`scans` table from `001_create_scans_table.sql` (feature 001) is unchanged.

---

## Frontend State Machine

### ScanState

```typescript
type State =
  | 'instructions'    // entry point — user sees tips + "Start scanning" button
  | 'scanning'        // FormScanner mounted and initializing/capturing
  | 'uploading'       // image captured; upload in progress
  | 'success'         // upload complete (terminal state)
  | 'error'           // SDK or upload error; ScanError component shown
  | 'already-scanned'; // server-detected duplicate (terminal state, gate at server load)
```

### State Transitions

| From            | Event                          | To              | Notes                              |
|-----------------|--------------------------------|-----------------|------------------------------------|
| *(page load)*   | `alreadyScanned === true`      | `already-scanned` | Terminal; set by server load      |
| *(page load)*   | `alreadyScanned === false`     | `instructions`  | Default entry point                |
| `instructions`  | User clicks "Start scanning"   | `scanning`      | `scanKey++` forces FormScanner remount |
| `scanning`      | Image captured                 | `uploading`     | `capturedImage` cached in state    |
| `scanning`      | SDK error thrown               | `error`         | `capturedImage` cleared            |
| `scanning`      | User clicks cancel             | `instructions`  | `capturedImage` cleared            |
| `uploading`     | `fetch` response `ok: true`    | `success`       | Terminal; history replaced         |
| `uploading`     | `fetch` error or non-ok        | `error`         | `capturedImage` retained           |
| `error`         | Retry (scan error type)        | `scanning`      | `scanKey++`, `capturedImage = ''`  |
| `error`         | Retry (upload error type)      | `uploading`     | Reuses `capturedImage`             |

### State Diagram

```
Page load ──┬── alreadyScanned: true ─────────────────── already-scanned (terminal)
            └── alreadyScanned: false ─── instructions
                                               │
                                    [Start scanning] (scanKey++)
                                               │
                                           scanning
                                          /   |   \
                              captured  /     |     \ cancel
                                       /   SDK err   \
                                 uploading   error   instructions
                                 /     \      |
                           ok  /       \ fail  └── [Retry scan] ──► scanning (scanKey++)
                              /         \          [Retry upload] ─► uploading
                          success       error
                        (terminal)    (upload)
```

---

## Error Types

```typescript
type ErrorType =
  | 'permission'    // MediaPermissionError — recoverable (user can re-grant)
  | 'unsupported'   // UnsupportedMediaDevicesError — non-recoverable
  | 'no-camera'     // MediaNotAvailableError — non-recoverable
  | 'license'       // LicenseError — non-recoverable
  | 'engine-error'  // WASM init failure — non-recoverable
  | 'unknown'       // UnknownError / fallback — recoverable
  | 'upload';       // Network/server error during upload — recoverable
```

| ErrorType      | SDK Exception                  | Recoverable | Retry button | Source                      |
|----------------|-------------------------------|-------------|-------------|------------------------------|
| `permission`   | `MediaPermissionError`         | ✅          | ✅          | `FormScanner.mapSdkError`   |
| `unsupported`  | `UnsupportedMediaDevicesError` | ❌          | ❌          | `FormScanner.mapSdkError`   |
| `no-camera`    | `MediaNotAvailableError`       | ❌          | ❌          | `FormScanner.mapSdkError`   |
| `license`      | `LicenseError`                 | ❌          | ❌          | `FormScanner.mapSdkError` (NEW) |
| `engine-error` | `getSdk()` rejection           | ❌          | ❌          | `FormScanner.notifyError`   |
| `unknown`      | `UnknownError` / fallback      | ✅          | ✅          | `FormScanner.mapSdkError`   |
| `upload`       | `fetch()` failure / non-ok     | ✅          | ✅          | `+page.svelte.doUpload`     |

---

## ScanError Object

```typescript
interface ScanError {
  type: ErrorType;      // which error occurred
  recoverable: boolean; // whether retry button is shown
  // message derived in ScanError.svelte: t(lang, `error.${type}`)
}
```

---

## Component API

### ScanInstructions.svelte (NEW)

```typescript
// Props
export let lang: string;    // language code for i18n
export let onStart: () => void; // called when "Start scanning" clicked
export let disabled = false;    // prevents double-click before Svelte re-renders (FR-016)
```

Pure presentational component. Renders 3 localized tips and a "Start scanning" button.
No internal state. Estimated size: ~45 lines.

### FormScanner.svelte (MODIFIED — internal change only)

No API changes. `mapSdkError` updated to handle `LicenseError → { type: 'license', recoverable: false }`.

Estimated size after change: ~92 lines (within 150-line limit).

### +page.svelte (MODIFIED)

```typescript
// Changed default
let state: State = 'instructions'; // was 'scanning'

// New variables
let scanKey = 0;            // incremented on each scanner reinit; drives {#key scanKey}
let capturedImage = '';     // cached image for upload retry; cleared on cancel/scan-error

// New/changed handlers
function handleCancelled(): void    // state → 'instructions' (was: state → 'scanning')
async function doUpload(): Promise<void>  // extracted upload logic (was: inline in handleCapture)
function handleRetry(): void        // upload-error → doUpload(); scan-error → scanKey++, scanning
```

Estimated size after change: ~108 lines (within 150-line limit).

---

## i18n Message Keys (New)

Added to `MessageKey` union and `Messages` interface in `messages.ts`:

| Key                   | English value                                                          |
|-----------------------|------------------------------------------------------------------------|
| `instructions.tip1`   | `"Scan the form with the camera, ensure you get a good quality photo"` |
| `instructions.tip2`   | `"Store the form in a safe place"`                                     |
| `instructions.tip3`   | `"We will start processing your refund as soon as possible"`           |
| `instructions.start`  | `"Start scanning"`                                                     |

All 10 languages receive English placeholder translations (via `placeholder(en)`) until
professional translations are supplied.

---

## Environment Variables (New)

Added to `packages/frontend/.env.local` template:

| Variable             | Package    | Default | Description                              |
|----------------------|------------|---------|------------------------------------------|
| `PUBLIC_PRIVACY_URL` | `frontend` | `'#'`   | Privacy Policy link URL (opens new tab)  |
| `PUBLIC_TERMS_URL`   | `frontend` | `'#'`   | Terms & Conditions link URL (opens new tab) |

Both are read via `$env/dynamic/public` in `+page.svelte`.
