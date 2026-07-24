# Research: Scanbot Exit Errors

**Feature**: 004-scanbot-exit-errors  
**Phase**: 0 — Pre-design unknowns resolved  
**Date**: 2026-05-22

---

## 1. Component Remount Pattern: {#key scanKey}

**Decision**: Force `FormScanner` remount using `{#key scanKey}` — increment `scanKey` on each
transition to scanning state.

**Rationale**: `FormScanner.svelte` initializes the Scanbot SDK in `onMount`. Svelte's `onMount`
runs exactly once per component lifecycle. If the component stays mounted, setting
`state = 'scanning'` multiple times will NOT re-trigger initialization. The scanner would remain
in whatever state it exited (cancelled, errored) without a fresh start.

Two options:
- `{#key scanKey}` — Svelte destroys and recreates `FormScanner` each time `scanKey` changes.
  The key is visible in the template, making remount intent explicit.
- Conditional `{#if state === 'scanning'}` — destroys the component when leaving scanning state,
  recreating it on return. No counter needed, but remount is implicit and tightly coupled to state.

`{#key scanKey}` is chosen: it allows the parent to control exactly when remount happens,
independently of `state` toggling. In particular, retry from an error state increments `scanKey`
while changing `state` — one operation, no intermediate flicker from state → undefined → state.

**Alternatives considered**:
- Exposing a `reinitialize()` method on `FormScanner` — Rejected: requires imperative API, couples
  parent to child internals, violates Single Responsibility.
- EventDispatcher + parent re-initialization — Rejected: same coupling concern.

---

## 2. Upload Image Caching for Retry

**Decision**: Cache the captured image as `let capturedImage: string = ''` in `+page.svelte`.
Extract upload logic into a local `doUpload()` async function called by `handleCapture` on first
capture and by `handleRetry` on upload retry.

**Rationale**: The spec requires that upload retry does NOT require recapture (US4, FR-015, SC-009).
The simplest store is the component's reactive state — no `localStorage`, no `IndexedDB`, no Svelte
store. If the user navigates away the variable is garbage-collected, matching the agreed assumption
"image cached in memory; lost if navigate away." Extracting `doUpload()` eliminates code duplication
between the initial capture path and retry path.

**Alternatives considered**:
- `localStorage` — Rejected: base64 images are 100–400 KB; `localStorage` has a 5 MB per-origin
  quota; stale data risk if a previous session's image remains.
- Blob URL (`URL.createObjectURL`) — Rejected: requires `File`/`Blob` conversion from base64; adds
  complexity with no benefit.

---

## 3. Error Type Naming: Spec vs Implementation

**Decision**: Use the shorter names already in `messages.ts` — do NOT rename to the spec's
hyphenated conceptual names.

| Spec name      | Implementation name | `messages.ts` key   |
|----------------|---------------------|---------------------|
| `license-error`| `license`           | `error.license`     |
| `unknown-error`| `unknown`           | `error.unknown`     |
| `upload-error` | `upload`            | `error.upload`      |
| `engine-error` | `engine-error`      | `error.engine-error`|
| `permission`   | `permission`        | `error.permission`  |
| `unsupported`  | `unsupported`       | `error.unsupported` |
| `no-camera`    | `no-camera`         | `error.no-camera`   |

**Rationale**: `ScanError.svelte` derives the message key as `` `error.${errorType}` ``. The
existing `messages.ts` keys use the shorter names (`error.license`, `error.unknown`,
`error.upload`). Renaming to hyphenated forms would require adding new message keys or renaming
existing ones, breaking existing tests. `engine-error` already uses a hyphen in both the type and
key (`error.engine-error`), so it stays unchanged.

---

## 4. LicenseError Detection

**Decision**: Add `LicenseError` handling to `mapSdkError` in `FormScanner.svelte`:

```typescript
if (name === 'LicenseError') return { type: 'license', recoverable: false };
```

**Rationale**: The current `mapSdkError` handles `MediaPermissionError`, `UnsupportedMediaDevicesError`,
and `MediaNotAvailableError`, but silently falls through for `LicenseError` to the `unknown`
(recoverable) bucket — a misleading recovery suggestion for a non-recoverable error. The Scanbot
SDK throws `LicenseError` by name from `createDocumentScanner`. The `(err as Error)?.name` check
is already in place; adding the case is a one-line change.

**Note on `checkLicense()` pre-check**: Existing unit tests mock a `checkLicense` export from
`$lib/scanbot/scanner`, but this function is not used in the current production component. Catching
the `LicenseError` exception is sufficient: it covers the same failure mode without adding a
redundant round-trip before launch. The pre-check mocks in tests are a historical artifact and
will be cleaned up as part of the `FormScanner.test.ts` update.

---

## 5. Footer Links — URL Configuration

**Decision**: Read `PUBLIC_PRIVACY_URL` and `PUBLIC_TERMS_URL` from `$env/dynamic/public`.
Default to `'#'` if not set. All links rendered with `target="_blank" rel="noopener noreferrer"`.

**Rationale**: Privacy Policy and T&Cs URLs differ across environments (development, staging,
production). Hardcoding creates maintenance risk and fails in non-production environments.
`'#'` as a safe fallback means links are always rendered without conditional template logic.

`rel="noopener noreferrer"` is required for all `target="_blank"` links — prevents the opened
tab from accessing `window.opener`, mitigating tabnabbing attacks (OWASP A05: Security
Misconfiguration).

**Placement**: Footer rendered outside the `{#if}` state chain, always visible regardless of
current state.

---

## 6. Initial State: Instructions

**Decision**: `+page.svelte` defaults `state = 'instructions'`. `FormScanner` is NOT mounted at
page load — only when the user explicitly clicks "Start scanning".

**Rationale**: SC-002 requires FormScanner not to initialize on page load. The instructions screen
provides guidance before scanner startup, reducing camera-permission confusion. The single-variable
change (`'scanning'` → `'instructions'` as the initial value) is the minimal implementation. No
other component changes are required.

---

## 7. Instructions i18n Keys

**Decision**: Add 4 new `MessageKey` entries to `messages.ts`:

| Key                  | English value                                                        |
|----------------------|----------------------------------------------------------------------|
| `instructions.tip1`  | "Scan the form with the camera, ensure you get a good quality photo" |
| `instructions.tip2`  | "Store the form in a safe place"                                     |
| `instructions.tip3`  | "We will start processing your refund as soon as possible"           |
| `instructions.start` | "Start scanning"                                                     |

**Rationale**: Following the existing `messages.ts` flat dot-notation key pattern, `instructions.*`
groups the keys logically without adding a new namespace mechanism. All 10 languages receive English
placeholder translations initially (consistent with `placeholder(en)` approach already in use).

---

## 8. Contracts

**Decision**: No new or modified API contracts. The existing `/api/scan/upload` endpoint
(`specs/003-form-scan/contracts/scan-upload.json`) is reused unchanged. No `contracts/` folder
is created for this feature.

**Rationale**: This iteration is purely frontend — no API surface changes. Creating a contracts
directory with a no-op reference document violates Principle III (simplicity, YAGNI).
