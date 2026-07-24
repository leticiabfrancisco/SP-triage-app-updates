# Feature Specification: Scanbot Exit Error Handling

**Feature Branch**: `004-scanbot-exit-errors`  
**Created**: May 21, 2026  
**Status**: Draft  
**Input**: User description: "When exiting the Scanbot scanning screen either due to hitting cancel or if the 'camera is already in use'. The user is returned to an empty page with only Privacy Policy and T&Cs viewable. This iteration should look to ensure all error and edges cases are caught."

## User Flow & State Diagram

```
┌─────────────────────────────────────────────────────────────┐
│ Page Load: /[lang]/form-scan?t={jwt}                        │
│ (Server checks JWT + prior success scan)                   │
└──────────────────────┬──────────────────────────────────────┘
                       │
         ┌─────────────┴──────────────┐
         │                            │
    ✓ No prior           ✓ Prior success
      success                scan exists
         │                            │
         ▼                            ▼
   ┌──────────────┐            ┌──────────────────┐
   │ Instructions │            │ ScanAlreadyScanned│
   │  State       │            │ (blocker screen) │
   │              │            │                  │
   │ Show: 3 tips │            │ Show: message +  │
   │ + "Start"    │            │ Privacy/T&Cs     │
   │ button       │            │                  │
   └──────────────┘            └──────────────────┘
         │
         │ [Start scanning]
         ▼
   ┌──────────────┐
   │  Scanning    │
   │  State       │
   │              │
   │ FormScanner  │
   │ initializes  │
   └──────────────┘
         │
    ┌────┴────────────────┬──────────────┬───────────┐
    │                     │              │           │
   Image                Error           Cancel      License
   captured             during init               or Engine
    │                   │              │           │
    ▼                   ▼              ▼           ▼
 Uploading         ScanError         Instructions  ScanError
 State             (message +        (return to    (no retry)
                   retry btn)        start)        
    │                 │              │
    ├─ Success ──────▶ ScanError
    │               (retry btn)      ├─ Retry btn ──▶ scanning state
    │                               │   (FormScanner unmounts/remounts)
    └─ Upload Error ─▶ ScanError    │
                    (retry btn)      └─ Privacy/T&Cs ──▶ navigate away
```

## Clarifications

### Session May 21, 2026

- Q: Where are Privacy Policy and T&Cs links displayed, and what behavior? → A: Footer links visible on ALL states (instructions, scanning, error, success); clicking opens in new tab; process page remains on screen
- Q: How are error messages and instructions localized? → A: Use existing SvelteKit i18n setup from `src/lib/i18n/`; keys stored alongside existing translations
- Q: What is retry behavior for upload failures? → A: Image cached in component state (memory); lost if navigate away/close; no hard retry limit

## User Scenarios & Testing *(mandatory)*

### User Story 1 - User Reviews Instructions and Starts Scanning (Priority: P1)

User lands on the process page and sees an instructions screen explaining the scanning process before attempting to scan. Screen displays three key tips in the chosen language and a "Start scanning" button. If user cancels mid-scan, they return to this instructions screen rather than an empty page.

**Why this priority**: Instructions upfront reduce scanning failures and support tickets. Returning to instructions after cancel gives users context and a clear way to retry without confusion.

**Independent Test**: 
- On page load (no prior scan), instructions screen appears with 3 tips and button in correct language.
- Click "Start scanning" → FormScanner initializes.
- From scanning state, click cancel → instructions screen reappears (not empty blocker).
- From instructions, click "Start scanning" again → fresh scanner initializes.

**Acceptance Scenarios**:

1. **Given** user lands on /[lang]/form-scan?t={jwt} with no prior scan, **When** page loads, **Then** instructions screen displays with tips: "Scan the form with camera for good quality photo", "Keep your form in a safe place", "We will process your refund as soon as possible" in chosen language
2. **Given** instructions screen is visible, **When** user clicks "Start scanning" button, **Then** FormScanner component initializes and enters scanning state
3. **Given** user is scanning, **When** user clicks cancel button, **Then** scanner closes and page returns to instructions screen (not empty blocker)
4. **Given** instructions screen is shown after cancel, **When** user clicks "Start scanning" again, **Then** FormScanner component unmounts/remounts for fresh initialization
5. **Given** instructions screen is visible, **When** user clicks Privacy Policy or T&Cs link, **Then** link navigates (instructions remain visible as option to return)

---

### User Story 2 - Camera Not Available Errors (Priority: P1)

Browser, OS, or SDK throws a camera-related error during scanner initialization, preventing Scanbot from accessing the camera. This includes: camera already in use by another app, camera hardware not available, browser does not support camera APIs, or user denied camera permission. Application must detect each error type and inform user with specific, actionable message, allowing retry for recoverable errors.

**SDK Error Types (per Scanbot Web SDK documentation)**:
- **MediaPermissionError** — user denied camera permission (recoverable via browser settings)
- **UnsupportedMediaDevicesError** — browser or OS does not support camera API (non-recoverable)
- **MediaNotAvailableError** — device has no camera hardware (non-recoverable in session)
- **LicenseError** — license key invalid or expired (non-recoverable without license update)
- **UnknownError** — any other initialization error (treat as potentially recoverable for user confidence)

**Why this priority**: This is a critical error path that prevents core functionality. Users must not be stranded with an inaccessible interface. Different error types require different messaging (e.g., "check browser permissions" vs. "camera not detected"). Handling gracefully maintains user confidence and reduces support burden.

**Independent Test**: With camera denied, error is caught, user sees permission-specific message and retry button. With no camera hardware, user sees hardware-specific message with no retry. User can navigate to Privacy Policy/T&Cs in error state. From recoverable error, retry button re-initializes scanner.

**Acceptance Scenarios**:

1. **Given** camera permission is denied, **When** scanner initializes, **Then** `MediaPermissionError` is caught and user sees message like "Camera permission denied. Please enable camera access in browser settings and retry."
2. **Given** permission error is displayed, **When** user clicks retry button, **Then** browser permission prompt appears again or appropriate message shows
3. **Given** device has no camera, **When** scanner initializes, **Then** `MediaNotAvailableError` is caught and user sees message like "No camera detected on this device"
4. **Given** browser does not support camera API, **When** scanner initializes, **Then** `UnsupportedMediaDevicesError` is caught and user sees message like "Your browser does not support camera access"
5. **Given** license is invalid/expired, **When** scanner initializes, **Then** `LicenseError` is caught and user sees message like "Scanning unavailable. Please contact support."
6. **Given** any error occurs, **When** error is displayed, **Then** Privacy Policy and T&Cs links remain clickable from the error state

---

### User Story 3 - Engine and License Initialization Errors (Priority: P2)

During scanner initialization, WASM engine files fail to load (CORS issue, missing files, browser rejection) or license check fails. These are non-recoverable in the current session. System must detect engine failure separately from camera errors and prevent misleading "try again" suggestions.

**Why this priority**: Engine failure is architecturally distinct from camera errors. Attempting to retry a missing WASM file or expired license wastes user time. Clear messaging distinguishes technical infrastructure issues (contact support) from user-controllable issues (enable permissions, reconnect camera).

**Independent Test**: With missing WASM files, error type is "engine-error" and no retry button is shown. With expired license, error type is "license" and user is directed to contact support.

**Acceptance Scenarios**:

1. **Given** WASM engine files cannot load (CORS, missing files, browser rejection), **When** scanner initializes, **Then** `engine-error` is caught and user sees message like "Scanning engine unavailable. Please try again later or contact support."
2. **Given** engine-error is displayed, **When** no retry button is present, **Then** user can only navigate to Privacy Policy/T&Cs or close the page
3. **Given** license is invalid, expired, or check fails, **When** scanner initializes, **Then** `license` error is caught and user sees message like "Scanning unavailable. Please contact support." (no retry button)

---

### User Story 4 - Upload Failure and Network Recovery (Priority: P2)

After successful image capture, network fails during upload to server. System must detect upload failure, keep page on process route (do not redirect), and allow user to retry without recapturing.

**Why this priority**: Affects data integrity and user confidence. Important for recovery scenarios where image is captured successfully but server communication fails.

**Independent Test**: Simulate network error during upload. Verify error message appears with retry button. Verify user can retry upload without recapturing the form.

**Acceptance Scenarios**:

1. **Given** image is captured successfully and upload begins, **When** network fails or server returns error, **Then** `upload` error is shown with retry button
2. **Given** upload error is displayed, **When** user clicks retry button, **Then** upload is attempted again without requiring a new image capture
3. **Given** upload fails, **When** user is shown error state, **Then** Privacy Policy and T&Cs links remain accessible

---

### Edge Cases

- What happens if user rapidly clicks cancel multiple times before scanner closes?
- How does system handle camera becoming unavailable mid-scan (e.g., another app takes control after scanner initializes)?
- What if browser tab loses focus while scanner is active? (Does Scanbot pause or throw error?)
- How does system behave if device orientation changes (portrait/landscape) during scan or error state?
- What if user closes the browser tab while scanner is initializing or uploading?
- How does error state react if language/locale changes mid-error display?
- What if camera becomes available again after showing "no camera" error?
- Can user navigate backward/forward through browser history during scan or error state?
- What if user attempts to refresh the page while scanner is active?
- How does the page handle if the JWT token expires while scanner is in progress?

## Requirements *(mandatory)*

### Functional Requirements

**Error Detection (during scanner initialization)**:
- **FR-001**: System MUST detect and handle `MediaPermissionError` (permission denied) from Scanbot SDK and map to `permission` error type (recoverable)
- **FR-002**: System MUST detect and handle `UnsupportedMediaDevicesError` (browser does not support camera) from Scanbot SDK and map to `unsupported` error type (non-recoverable)
- **FR-003**: System MUST detect and handle `MediaNotAvailableError` (no camera hardware) from Scanbot SDK and map to `no-camera` error type (non-recoverable)
- **FR-004**: System MUST detect and handle `LicenseError` (invalid/expired license) from Scanbot SDK and map to `license` error type (non-recoverable)
- **FR-005**: System MUST detect and handle engine initialization failures (missing WASM, CORS blocks, browser rejection) and map to `engine-error` error type (non-recoverable)
- **FR-006**: System MUST detect and handle any other initialization errors and map to `unknown` error type (treated as recoverable for user confidence)
- **FR-007**: System MUST distinguish between initialization errors (Promise rejection) and runtime errors (via SDK `onError` callback if applicable) and handle each separately

**Error Messaging & Recovery**:
- **FR-008**: System MUST provide localized, user-friendly error messages for each error type that clearly explain the problem and suggest action (e.g., "check browser settings", "contact support", "try camera app")
- **FR-009**: System MUST display retry button only for recoverable errors (`permission`, `unknown`, `upload`)
- **FR-010**: System MUST NOT display retry button for non-recoverable errors (`engine-error`, `license`, `unsupported`, `no-camera`)
- **FR-011**: System MUST display footer links (Privacy Policy, T&Cs) on ALL states (instructions, scanning, error, success); clicking opens link in new tab; process page remains visible and operational

**State Management**:
- **FR-019**: System MUST display instructions screen as the initial state on page load (showing 3 tips and "Start scanning" button)
- **FR-012**: System MUST transition from `instructions` to `scanning` state when user clicks "Start scanning" button
- **FR-013**: System MUST only initialize FormScanner when transitioning to `scanning` state (not on page load)
- **FR-014**: System MUST transition back to `instructions` state when user clicks cancel button during scan (not to an error blocker)
- **FR-014a**: System MUST clean up and release camera resources when transitioning from `scanning` back to `instructions`
- **FR-014b**: System MUST allow user to click "Start scanning" again from `instructions` state, which unmounts and remounts FormScanner for fresh initialization
- **FR-014c**: When user clicks Privacy Policy or T&Cs from `instructions` state, link MUST navigate without changing state (instructions remain as option to return)
- **FR-015**: System MUST handle network interruptions during image upload with appropriate `upload` error type and retry capability (retry attempts upload again, not return to instructions)
- **FR-016**: System MUST prevent multiple simultaneous scan attempts (debounce on "Start scanning" button and error retry clicks)
- **FR-017**: System MUST clear camera access and resources when exiting scanning screen via any path (cancel, error, success)
- **FR-018**: System MUST keep Privacy Policy and T&Cs links functional in all states

### Key Entities

- **ScanState**: Represents current state of scanning operation within the page (`instructions`, `scanning`, `uploading`, `success`, `error`, `already-scanned`)
  - `instructions` — page loaded, user sees instruction screen with tips and "Start scanning" button
  - `scanning` — user clicked "Start scanning"; FormScanner is initialized and ready for capture
  - `uploading` — image has been captured and upload is in progress
  - `success` — upload completed successfully, confirmation screen shown
  - `error` — error occurred during initialization, upload, or runtime; error component shown with optional retry button
  - `already-scanned` — server detected prior successful scan for this JWT ref; blocker screen shown

- **ErrorType**: Classification of errors that can occur (mapped from Scanbot SDK exceptions plus custom types)
  - `permission` (recoverable) — `MediaPermissionError`; user denied camera access via browser/OS
  - `unsupported` (non-recoverable) — `UnsupportedMediaDevicesError`; browser/OS does not support camera API
  - `no-camera` (non-recoverable) — `MediaNotAvailableError`; device has no camera hardware
  - `license` (non-recoverable) — `LicenseError`; license key invalid, expired, or failed validation
  - `engine-error` (non-recoverable) — WASM engine init failure (missing files, CORS, browser rejection)
  - `unknown` (recoverable) — `UnknownError` or any other init error; treat as potentially recoverable
  - `upload` (recoverable) — network or server error during image upload

- **ScanError**: Container for error state information
  - `type: ErrorType` — which error occurred
  - `recoverable: boolean` — whether retry button should be shown
  - `message: string` — localized user-facing message

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Instructions screen displays on page load with all 3 tips in chosen language and "Start scanning" button is visible and clickable
- **SC-002**: FormScanner does NOT initialize on page load; it only initializes when user clicks "Start scanning" from instructions
- **SC-003**: All Scanbot SDK error types (`MediaPermissionError`, `UnsupportedMediaDevicesError`, `MediaNotAvailableError`, `LicenseError`, `UnknownError`) are caught during scanner initialization and mapped to correct error type without application crash
- **SC-004**: Engine initialization errors (missing WASM, CORS failure, browser rejection) are caught separately and mapped to `engine-error` type (distinct from camera errors)
- **SC-005**: Upload network errors are caught and mapped to `upload` error type with retry capability
- **SC-006**: Cancel during scan transitions user back to instructions screen (not error blocker)
- **SC-007**: 100% of error scenarios result in user seeing `ScanError` component with Privacy Policy/T&Cs links remaining accessible
- **SC-008**: Recoverable errors (`permission`, `unknown`, `upload`) show retry button; non-recoverable errors (`engine-error`, `license`, `unsupported`, `no-camera`) do NOT
- **SC-009**: Users can recover from recoverable errors via retry button, which re-initializes scanner or retries upload without requiring page reload
- **SC-010**: No unhandled JavaScript exceptions thrown during error scenarios (zero production errors related to error handling)
- **SC-011**: Camera resources are released in all exit paths (cancel, error, success), verified by no repeated "camera already in use" errors on immediate page refresh
- **SC-012**: "Start scanning" button response time is under 2 seconds from click to scanner initialization
- **SC-013**: Cancel button response time is under 500ms from user click to scanner cleanup and return to instructions state
- **SC-014**: Error message display latency is under 1 second from error detection to user seeing `ScanError` component
- **SC-015**: Retry button response time is under 2 seconds from click to scanner re-initialization or upload retry attempt

## Assumptions

**Scanbot SDK Behavior** (per official documentation at `docs.scanbot.io/web/document-scanner-sdk/detailed-setup-guide/handling-errors/`):
- Scanbot SDK throws 5 named exception types during scanner initialization: `MediaPermissionError`, `UnsupportedMediaDevicesError`, `MediaNotAvailableError`, `LicenseError`, `UnknownError`
- Errors during scanner creation (Promise rejection) are distinct from errors after scanner starts (handled via SDK `onError` callback)
- License validity must be checked manually via `sdk.getLicenseInfo().isValid()` — there is no internal continuous validation
- SDK returns `null` when user cancels scanning (not an error)

**Browser & OS Behavior**:
- Browser's camera permissions remain under browser control and can be re-granted by user through browser settings
- Camera access can be revoked by OS/browser at any time or become unavailable if another app takes control
- Device orientation changes do not throw errors (handled by browser/SDK)
- Tab backgrounding does not automatically throw an error (behavior may depend on browser)
- Closing the browser tab terminates all promises and cleanup

**Application Assumptions**:
- Instructions screen (new `ScanInstructions.svelte` component) displays 3 localized tips and a "Start scanning" button
- All error messages and instructions text use existing SvelteKit i18n setup from `src/lib/i18n/`; keys stored alongside existing application translations
- Instructions screen remains accessible from all states via clear navigation or return mechanism
- FormScanner component is NOT initialized on page load; it only initializes when user clicks "Start scanning" button from instructions
- Network errors during upload do NOT return to instructions; they show error state with retry button for upload retry only
- Captured image is cached in component state (memory) during upload error state; if user navigates away or closes page, image is lost and user must recapture
- No hard limit on retry attempts; user can retry upload as many times as needed until success or they navigate away
- Component key or conditional rendering in parent (`+page.svelte`) can force unmount/remount of `FormScanner` when transitioning from `instructions` back to `scanning` state (e.g., `{#key scanKey}` or conditional `{#if state === 'scanning'}`), ensuring fresh `onMount`
- Privacy Policy and T&Cs footer links are visible on all states (instructions, scanning, error, success) and open in new tabs when clicked; process page remains on screen and functional
- Existing error component (`ScanError.svelte`) can be extended to cover all new error types with `recoverable` flag
- Cancel button exists in Scanbot RTU UI and returns `null` result (already implemented by SDK)
- JWT token remains valid throughout the scan session (token expiry mid-scan is out of scope — requires separate token refresh flow)

**Out of Scope for This Iteration**:
- Errors that occur mid-scan after scanner is successfully initialized (e.g., camera cut off while scanning, tab backgrounded) — handled by SDK's `onError` callback if applicable; this feature focuses on initialization and upload errors
- Token refresh if JWT expires during scan — requires a separate session-extension feature
- Automatic retry logic — only manual retry via button is in scope
- Uploading partial captures on network failure — upload is atomic (full image or none)
