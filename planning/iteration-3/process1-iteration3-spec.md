# Spec: Tax Free Shopper — Process 1: Form Scan

## Overview

This iteration delivers the first shopper-facing process: scanning a physical tax-free A4 form using the shopper's phone camera. The shopper arrives at this page after completing language selection in Iteration 2. The page uses the Scanbot Web SDK's **Ready-to-Use UI (RTU UI)** to provide an integrated scanning experience with an A4 viewfinder overlay, built-in real-time guidance, and automatic capture. Once a quality image is captured, it is uploaded to Azure Blob Storage, the scan attempt is recorded in the database as an audit entry, and the shopper is shown a success confirmation with a link to the Planet shopper portal.

This process is triggered by a QR code printed on the physical tax-free form. The JWT token embedded in the URL carries the form reference (`ref`) which uniquely identifies the form being scanned.

## Goals

- Integrate Scanbot Web SDK RTU UI for in-browser document scanning
- Configure the RTU UI for single-page scanning with an A4 viewfinder overlay and without a review screen
- Apply Planet's black and white brand palette to the RTU UI
- Localise the RTU UI scanner strings for all 10 supported languages
- Handle all SDK error types (camera permission, unsupported browser, license, unknown) with named error handling
- Check license validity before launching the scanner
- Upload the captured image to Azure Blob Storage
- Record every scan attempt (success and failure) in the database as an audit entry
- Show a success confirmation page and direct the shopper to the Planet shopper portal
- Show a failure/error state and allow the shopper to retry
- All unit and integration tests pass

## Non-Goals

- No content recognition or form data extraction — image capture only
- No downstream processing of the image — out of scope
- No analytics events — that is iteration 6
- No second-scan security service or complex verification flow — the system does block re-scanning of the same form reference with a simple database check, but a dedicated security service is a future iteration
- No Document Quality Analyzer (DoQA) — DoQA is a post-capture OCR suitability tool and does not support the non-Latin characters present on tax-free forms

---

## How the Scanbot RTU UI Works

Understanding these facts is critical to correct implementation:

- The RTU UI is imported from `scanbot-web-sdk/ui` — **not** `scanbot-web-sdk`
- The SDK must be initialised with a dynamic import inside `onMount` — SvelteKit is SSR-based and a top-level import will crash the server bundle
- The WASM engine files must be self-hosted in the SvelteKit `static/wasm/` folder using `vite-plugin-static-copy` — CDN is only suitable for quick prototyping
- Use the `document-scanner` engine flavor — not `complete` — as it is significantly smaller and covers all features needed
- `ScanbotSDK.UI.createDocumentScanner(config)` is an **async call that blocks until scanning is complete** — it returns a result object or `null` if the shopper cancels
- The RTU UI renders its **own full-screen overlay** — no custom container div, no custom camera view, no custom guidance overlay is needed
- All real-time user guidance (blur, skew, lighting, document detection) is handled **internally** by the RTU UI
- Colour customisation is done via `config.palette` properties on the `DocumentScanningFlow` config object
- String localisation is done via `config.localization` properties on the `DocumentScanningFlow` config object
- There is no internal license expiry check — `getLicenseInfo()` must be called manually before launching the scanner
- SDK errors must be caught by name: `MediaPermissionError`, `UnsupportedMediaDevicesError`, `MediaNotAvailableError`, `LicenseError`
- Do not clone image objects — upload and release the reference immediately to avoid memory issues

---

## User Stories

### US-01: SDK Initialisation and License Check

**As a** shopper who has arrived at the form scan page,
**I want** the scanner to initialise correctly and check that the license is valid before launching,
**So that** I am shown a clear message if scanning is unavailable rather than a silent failure.

**Acceptance Criteria:**
- The SDK is imported dynamically inside `onMount` using `await import('scanbot-web-sdk/ui')` — never as a top-level import
- The SDK is initialised as a singleton — not re-initialised on each scan attempt
- Initialisation happens inside `onMount` guarded by `if (browser)` — never on the server
- The `enginePath` points to `/wasm/` (self-hosted, copied by `vite-plugin-static-copy` at build time)
- The engine flavor used is `document-scanner` — not `complete`
- Before launching the scanner, `sdk.getLicenseInfo()` is called and `isValid()` checked
- If the license is invalid or expired, the shopper sees a friendly error message and the scanner does not launch
- The Scanbot license key is read from environment variable `PUBLIC_SCANBOT_LICENSE_KEY` — empty string for dev trial mode (60 seconds per session)
- The scanner launches automatically once the engine is ready and the license is valid — no button tap or instruction screen is shown on the page
- Before launching the scanner, the system checks whether a successful scan record already exists for this `ref`. If one exists, the scanner does not launch and the shopper sees a localised "form already scanned" message — no retry button is shown

---

### US-02: A4 Viewfinder Scanning Configuration

**As a** shopper scanning a tax-free form,
**I want** to see an A4-shaped viewfinder overlay that guides me to position the form correctly,
**So that** the scanner auto-captures when the form is correctly aligned without me needing to tap a button.

**Acceptance Criteria:**
- `config.outputSettings.pagesScanLimit` is set to `1`
- `config.screens.camera.introduction.showAutomatically` is set to `false` (no tutorial screen — shopper has already been guided by the language selection page)
- `config.screens.camera.viewFinder.visible` is set to `true`
- `config.screens.camera.viewFinder.aspectRatio` is set to A4 proportions: `new ScanbotSDK.Config.AspectRatio({ height: 297, width: 210 })`
- `config.screens.camera.viewFinder.style.strokeColor` is set to `#FFFFFF`
- `config.screens.camera.viewFinder.style.strokeWidth` is set to `3`
- `config.screens.camera.viewFinder.style.cornerRadius` is set to `10`
- `config.screens.camera.acknowledgement.acknowledgementMode` is set to `"NONE"` (viewfinder handles alignment — acknowledgement is redundant)
- `config.screens.review.enabled` is set to `false` (no multi-page review screen)
- The scanner auto-captures when the form is correctly positioned within the viewfinder

---

### US-03: Planet Brand Colour Palette

**As a** shopper using the scanner,
**I want** the scanner UI to match Planet's black and white minimalist brand,
**So that** the experience feels consistent with the rest of the shopper journey.

**Acceptance Criteria:**
- The RTU UI palette is configured via `config.palette` on the `DocumentScanningFlow` object
- The following palette values are applied:
  - `sbColorPrimary`: `#000000`
  - `sbColorPrimaryDisabled`: `#F5F5F5`
  - `sbColorNegative`: `#FF3737`
  - `sbColorPositive`: `#000000`
  - `sbColorWarning`: `#404040`
  - `sbColorSecondary`: `#F5F5F5`
  - `sbColorSecondaryDisabled`: `#E5E5E5`
  - `sbColorOnPrimary`: `#FFFFFF`
  - `sbColorOnSecondary`: `#000000`
  - `sbColorSurface`: `#FFFFFF`
  - `sbColorOutline`: `#E5E5E5`
  - `sbColorOnSurfaceVariant`: `#404040`
  - `sbColorOnSurface`: `#000000`
  - `sbColorSurfaceLow`: `#26000000`
  - `sbColorSurfaceHigh`: `#7A000000`
  - `sbColorModalOverlay`: `#A3000000`

---

### US-04: Localised Scanner Strings

**As a** shopper who has selected their language,
**I want** the scanner guidance text to appear in my chosen language,
**So that** the scanning instructions are understandable.

**Acceptance Criteria:**
- Scanner strings are set via `config.localization` on the `DocumentScanningFlow` object
- The following strings are localised for all 10 supported languages:
  - `cameraTopBarTitle`
  - `cameraUserGuidanceNoDocumentFound`
  - `cameraUserGuidanceTooDark`
  - `cameraUserGuidanceTooSmall`
  - `cameraUserGuidanceTooBig`
  - `cameraUserGuidanceOkTooUnsharp`
  - `cameraUserGuidanceOkBadAngles`
  - `reviewScreenSubmitButtonTitle`
- English strings are complete; other languages use machine-translated placeholder strings marked with `// TODO: professional translation`

---

### US-05: Named Error Handling

**As a** shopper whose device cannot scan,
**I want** to see a specific, friendly message explaining why scanning is unavailable,
**So that** I know what to do next rather than seeing a blank or broken screen.

**Acceptance Criteria:**
- Errors from `createDocumentScanner` are caught and handled by named type:
  - `MediaPermissionError` — "Camera access is needed to scan your form. Please enable it in your browser settings."
  - `UnsupportedMediaDevicesError` — "Your browser doesn't support camera scanning. Please try opening this page in Safari."
  - `MediaNotAvailableError` — "No camera was found on your device."
  - `LicenseError` — "Scanning is temporarily unavailable. Please try again later."
  - Any other error — generic friendly message with retry option
- Each error message is shown in the shopper's selected language
- A retry button is shown for recoverable errors (permission, unknown)
- Non-recoverable errors (unsupported browser, no camera) show the message without a retry button
- If the scanning engine itself fails to load (WASM files unavailable or blocked by the browser), the shopper sees a localised friendly message — no retry button is shown (non-recoverable)

---

### US-06: Scan Result Handling and Image Upload

**As a** system processing the scan result,
**I want** the captured image to be correctly extracted and uploaded,
**So that** the form image is stored and auditable.

**Acceptance Criteria:**
- If `result` is `null` (shopper cancelled), the page returns to scanning state with no error shown
- The image is extracted from `result.document.pages[0].documentImage`
- `documentImage` is null-checked before calling `.toBase64String('image/jpeg')` — if null, the shopper sees an error with retry
- The image reference is released immediately after the base64 string is extracted — the document object is not cloned or stored in component state
- The base64 image is sent to `POST /api/scan/upload` along with `ref` and `process`
- While the upload is in progress, the shopper sees a non-interactive loading state with a localised "Uploading…" message and spinner — no cancel option is presented
- On upload success, the shopper is shown the success confirmation page (US-08)
- On upload failure (timeout, connectivity loss, or server error), the shopper sees a localised error message and a "Try again" button — no automatic retry is attempted

---

### US-07: Scan Audit Record

**As a** system maintaining an audit trail,
**I want** every scan attempt to be recorded in the database,
**So that** there is a complete queryable audit log of all form scans.

**Acceptance Criteria:**
- A successful scan creates a `scans` record containing:
  - `ref` — form reference from the JWT
  - `process` — `"form-scan"`
  - `outcome` — `"success"`
  - `failure_reason` — `null`
  - `blob_url` — full Azure Blob Storage URL
  - `timestamp` — ISO 8601 UTC
- A failed upload creates a `scans` record with `outcome: "failure"`, `failure_reason: "upload_error"`, `blob_url: null`
- Images stored in Azure Blob Storage container per environment (`dev`, `test`, `prod`)
- Blob named `{ref}_{unix_timestamp}.jpg`
- If upload succeeds but DB write fails, the shopper sees success and the error is logged for ops

---

### US-08: Success Confirmation and Portal Redirect

**As a** shopper whose scan was successful,
**I want** to see a confirmation message and be directed to the Planet shopper portal,
**So that** I know the scan worked and I know what to do next.

**Acceptance Criteria:**
- A success page is shown with a confirmation heading, next steps explanation, and portal button
- The portal link opens in the same tab on mobile
- The portal URL is read from environment variable `PUBLIC_PORTAL_URL`
- The success page is WCAG 2.1 AA compliant
- The success page uses the Planet black and white minimalist style
- All copy is in the shopper's selected language

---

## Constraints

- Builds on Iterations 1 and 2
- Scanbot Web SDK RTU UI (`scanbot-web-sdk/ui`) must be used — not the Classic UI
- WASM engine files must be self-hosted using `vite-plugin-static-copy` — CDN not acceptable beyond prototyping
- Engine flavor must be `document-scanner` — not `complete`
- Images stored in Azure Blob Storage using `@azure/storage-blob`
- Azurite used locally for dev — no real Azure account required during development
- Database schema is additive — no changes to existing tables
- Token validation handled by the existing process route guard from Iteration 2
- All scanner strings localised for all 10 languages via `config.localization`
- `PUBLIC_SCANBOT_LICENSE_KEY` empty string = 60-second dev trial mode
- Stored form images must be private — direct URL access without a valid signed token must be refused; ops access uses time-limited signed tokens generated on demand
- If a successful scan record exists for the form reference, the scanner must not launch — the shopper sees a localised "form already scanned" message
- After a successful scan, back navigation must return the shopper to the success confirmation screen — the scan-ready state must not be re-exposed via browser history
- Data retention for form images and audit records is managed by operational policy outside this iteration — automated deletion is not in scope

---

## Review & Acceptance Checklist

- [ ] SDK imported dynamically inside `onMount` — never as top-level import
- [ ] Engine flavor is `document-scanner` — not `complete`
- [ ] WASM files self-hosted in `static/wasm/` via `vite-plugin-static-copy`
- [ ] `enginePath` set to `/wasm/`
- [ ] `getLicenseInfo().isValid()` checked before scanner launch
- [ ] Scanner launched via `ScanbotSDK.UI.createDocumentScanner(config)` — no custom container
- [ ] `pagesScanLimit` is `1`
- [ ] Introduction screen disabled
- [ ] A4 viewfinder enabled with correct aspect ratio `{height: 297, width: 210}`
- [ ] Viewfinder stroke white, width 3, corner radius 10
- [ ] Acknowledgement mode `"NONE"`
- [ ] Review screen disabled
- [ ] Planet palette applied via `config.palette` — all 16 properties set
- [ ] Scanner strings localised via `config.localization` for all 10 languages
- [ ] `null` result (cancel) handled gracefully — no error shown, returns to scanning
- [ ] `documentImage` null-checked before extraction
- [ ] Image reference released immediately after extraction — not cloned or stored
- [ ] Named error handling for all 4 SDK error types
- [ ] Non-recoverable errors shown without retry button
- [ ] Image uploaded to correct Azure Blob container for environment
- [ ] Blob named `{ref}_{timestamp}.jpg`
- [ ] Successful scan recorded in database with correct fields
- [ ] Failed upload recorded in database with `outcome: failure`
- [ ] Upload success + DB failure logs error, shows success to shopper
- [ ] Success page shown with portal link in shopper's language
- [ ] Error/retry state shown on upload failure
- [ ] WCAG 2.1 AA on success and error states
- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] All Iteration 1 and 2 tests continue to pass
- [ ] Scanner launches automatically — no button tap or instruction screen on page
- [ ] Duplicate scan check performed before scanner launch
- [ ] "Form already scanned" message shown when prior successful scan exists for ref — no retry button
- [ ] Upload in-progress loading state shown with localised "Uploading…" text and spinner — no cancel option
- [ ] Upload failure shows manual "Try again" button only — no automatic retry
- [ ] Engine load failure shows localised friendly message without retry button
- [ ] Stored images have private container access — not publicly accessible via URL
- [ ] Back navigation after successful scan returns to success confirmation — scan-ready state not re-exposed
