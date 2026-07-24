# Feature Specification: Tax Free Form Scan

**Feature Branch**: `003-form-scan`  
**Created**: 2026-05-17  
**Status**: Draft  
**Input**: User description: "Iteration 3 — Tax Free Shopper Process 1: Form Scan"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Successful Form Scan and Confirmation (Priority: P1)

A shopper arrives at the form scan page after completing language selection. They point their phone camera at their physical A4 tax-free form. An A4-shaped viewfinder guides them to align the form correctly. Once aligned, the scanner auto-captures the image without any tap required. The shopper is shown a success confirmation screen with a link to the Planet shopper portal.

**Why this priority**: This is the primary shopper journey. All other stories support or protect this flow.

**Independent Test**: Can be tested end-to-end by loading the form scan page with a valid JWT, pointing at an A4 document, and verifying a success screen appears with a portal link. Delivers the core product value independently.

**Acceptance Scenarios**:

1. **Given** a shopper is on the form scan page with a valid JWT, **When** they align their A4 tax-free form within the viewfinder, **Then** the scanner auto-captures the image and the shopper is shown a success confirmation screen
2. **Given** the scanner has captured the image, **When** the upload begins, **Then** the shopper sees a non-interactive loading state with a localised "Uploading…" message and spinner, with no cancel option
3. **Given** a successful scan, **When** the image is uploaded, **Then** the shopper sees a confirmation heading, next-steps explanation, and a portal button in their selected language
4. **Given** a success confirmation, **When** the shopper taps the portal button, **Then** the portal opens in the same browser tab
5. **Given** a shopper scans successfully, **When** the upload completes, **Then** a scan audit record is created with outcome "success" and the blob URL
6. **Given** a shopper has seen the success confirmation, **When** they tap the browser back button, **Then** they are returned to the success confirmation screen — the scan-ready state does not reappear
7. **Given** the image upload fails (timeout, connectivity loss, or server error), **When** the failure is detected, **Then** a localised error message and a "Try again" button are shown — no automatic retry is attempted

---

### User Story 2 - Scanner Initialisation and License Validation (Priority: P1)

Before the scanner launches, the system initialises the scanning engine and checks that the scanning license is valid. If the license is invalid or expired, the shopper sees a clear, friendly message in their language rather than a broken or blank screen.

**Why this priority**: Without successful initialisation and license validation, scanning cannot begin. This is a prerequisite to all scanning scenarios.

**Independent Test**: Can be tested by loading the scan page with an expired license key and verifying the friendly error message appears without launching the scanner.

**Acceptance Scenarios**:

1. **Given** the scan page loads, **When** the scanning engine initialises for the first time, **Then** the engine is ready and the license is checked before the scanner launches
2. **Given** initialisation and license check both succeed, **When** the engine is ready, **Then** the scanner launches automatically — no button tap or separate instruction screen is required
3. **Given** the scanning engine has already been initialised during the session, **When** the shopper attempts a second scan, **Then** the engine is reused without re-initialising
3. **Given** the scanning license is invalid or expired, **When** the shopper reaches the scan page, **Then** a friendly message is shown and the scanner does not launch
4. **Given** the scanning engine fails to load (e.g. engine files unavailable or blocked by the browser), **When** initialisation fails, **Then** a localised friendly message is shown and no retry button is presented
5. **Given** a successful scan record already exists for this form reference, **When** the shopper arrives at the scan page, **Then** the scanner does NOT launch and a localised message informs the shopper that this form has already been scanned
6. **Given** the scan page is rendered, **When** it is accessed on the server, **Then** the scanning engine does NOT initialise (client-only initialisation)

---

### User Story 3 - A4 Viewfinder Guidance (Priority: P1)

The shopper sees an A4-shaped white-bordered viewfinder overlay when the scanner is open. Real-time on-screen guidance tells the shopper if the form is too small, too dark, blurry, or at a bad angle. The scanner captures automatically once the form is correctly aligned — no tap required.

**Why this priority**: The viewfinder configuration is what makes the scanning experience usable on mobile. Without it, shoppers would not know how to position the form.

**Independent Test**: Can be tested by opening the scanner and observing: (a) an A4-proportioned white rectangle on screen, (b) text guidance updating in real time, (c) automatic capture without a tap button.

**Acceptance Scenarios**:

1. **Given** the scanner is open, **When** no form is detected, **Then** guidance text tells the shopper no document was found
2. **Given** the scanner is open, **When** the form is present but the image is too dark, **Then** guidance text advises the shopper to find better lighting
3. **Given** the scanner is open, **When** the form fills the viewfinder and is well-lit and sharp, **Then** the scanner automatically captures without any tap
4. **Given** the scanner captures, **When** the capture is complete, **Then** no multi-page review screen is shown — the result is processed immediately

---

### User Story 4 - Camera and Device Error Handling (Priority: P2)

If the shopper's device or browser cannot support camera scanning, they see a specific, friendly message explaining what went wrong and — where possible — what to do next. Recoverable errors include a retry button; non-recoverable errors do not.

**Why this priority**: Error handling protects the shopper experience and prevents silent failures. Less common than the happy path but critical for trust.

**Independent Test**: Can be tested by loading the scan page on a device with camera permission denied and verifying the specific camera-permission error message and retry button appear.

**Acceptance Scenarios**:

1. **Given** the shopper denies camera permission, **When** the scanner attempts to launch, **Then** a message explains camera access is needed and a retry button is shown
2. **Given** the shopper is on an unsupported browser, **When** the scanner attempts to launch, **Then** a message advises them to open in a supported browser and no retry button is shown
3. **Given** the device has no camera, **When** the scanner attempts to launch, **Then** a message explains no camera was found and no retry button is shown
4. **Given** the scanning license has expired, **When** the scanner attempts to launch, **Then** a message states scanning is temporarily unavailable and no retry button is shown
5. **Given** an unexpected scanning error, **When** it occurs, **Then** a generic friendly message is shown with a retry button

---

### User Story 5 - Cancelled Scan Recovery (Priority: P2)

If the shopper dismisses or cancels the scanner without capturing, they are returned to the scan page in its ready state with no error message shown.

**Why this priority**: A cancel is a normal interaction, not an error. Silently returning to the ready state gives shoppers a clear recovery path.

**Independent Test**: Can be tested by opening the scanner, cancelling, and verifying the scan page resets to its initial ready state without an error.

**Acceptance Scenarios**:

1. **Given** the scanner is open, **When** the shopper cancels without capturing, **Then** the scan page returns to its ready state
2. **Given** the shopper cancels, **When** the page resets, **Then** no error message or failed-scan state is shown

---

### User Story 6 - Localised Scanner Text (Priority: P2)

All on-screen scanner guidance text, headings, and buttons appear in the shopper's selected language. The same language is used on both the scanner overlay and the success/error screens.

**Why this priority**: Language consistency is a requirement of the tax-free process and directly impacts shopper comprehension.

**Independent Test**: Can be tested by selecting each of the 10 supported languages and verifying the scanner overlay guidance strings appear in that language.

**Acceptance Scenarios**:

1. **Given** a shopper has selected a language, **When** the scanner opens, **Then** all scanner guidance text is in that language
2. **Given** a shopper has selected a right-to-left language, **When** the scanner opens, **Then** the text direction is appropriate for that language
3. **Given** all 10 supported languages, **When** tested individually, **Then** scanner strings are translated for each language

---

### User Story 7 - Scan Attempt Audit Record (Priority: P3)

Every scan attempt — whether successful or failed — is recorded in the database with enough detail to support operational review, debugging, and compliance reporting.

**Why this priority**: Audit logging is a backend concern that does not affect the shopper experience directly but is required for operational and compliance purposes.

**Independent Test**: Can be tested by triggering a successful scan and a failed upload, then querying the database to verify the correct records were created with the correct fields.

**Acceptance Scenarios**:

1. **Given** a successful scan and upload, **When** the operation completes, **Then** a scan record exists with outcome "success", the blob URL, form reference, and timestamp
2. **Given** a failed image upload, **When** the error occurs, **Then** a scan record exists with outcome "failure" and failure reason "upload_error"
3. **Given** the upload succeeds but the database write fails, **When** the error occurs, **Then** the shopper still sees the success confirmation and the error is logged for operations

---

### Edge Cases

- What happens when the captured image data is null or corrupt after scanning? **→ Resolved:** null-check before extraction; show a localised error with retry button. Corrupt data is treated as a failed scan — same error path
- How does the system handle an upload timeout or connectivity loss mid-upload? **→ Resolved:** show a localised error message and a "Try again" button; no automatic retry is attempted
- What happens if the database is unavailable when writing the audit record? **→ Resolved:** if upload succeeds but database write fails, the shopper sees success confirmation and the error is logged for operations
- How does the page behave if the shopper navigates back after a successful scan? **→ Resolved:** redirect to success confirmation — the scan-ready state must not be re-exposed via browser history
- What if the scanning engine fails to initialise (WASM load error)? **→ Resolved:** show a localised friendly message with no retry button — same pattern as license failure

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST initialise the scanning engine once per session on the client — never on the server
- **FR-002**: The system MUST validate the scanning license before launching the scanner on each scan attempt
- **FR-003**: The system MUST present an A4-proportioned viewfinder that auto-captures when the form is correctly aligned
- **FR-004**: The system MUST disable the multi-page review screen — one capture leads directly to upload
- **FR-005**: The system MUST apply the Planet black and white brand palette to all scanner UI elements
- **FR-006**: The system MUST display all scanner guidance text and error messages in the shopper's selected language
- **FR-007**: The system MUST support localised scanner strings for all 10 supported languages
- **FR-008**: The system MUST handle seven named scanner error types with specific, friendly messages per error type: camera permission denied, unsupported browser, no camera detected, license expired, engine-load failure, unexpected/unknown error, and upload failure
- **FR-009**: The system MUST show a retry button only for recoverable errors (camera permission denied, unknown errors)
- **FR-010**: The system MUST extract the captured form image and upload it to cloud object storage
- **FR-011**: The system MUST name stored images using the form reference and the capture timestamp
- **FR-012**: The system MUST store images in the correct environment-scoped storage container
- **FR-013**: The system MUST release the image reference immediately after extraction — images MUST NOT be stored in component state
- **FR-014**: The system MUST display a non-interactive loading state (localised spinner and "Uploading…" message, no cancel) while an upload is in progress
- **FR-015**: The system MUST record every scan attempt in the audit database with outcome, form reference, process name, and timestamp
- **FR-016**: The system MUST show a success confirmation page with a portal link after a successful upload
- **FR-017**: The portal link MUST open in the same browser tab
- **FR-018**: A cancelled scan (no capture) MUST return the shopper to the scan ready state without an error message
- **FR-019**: The system MUST read the scanning license key from an environment variable; an empty key enables a 60-second trial mode
- **FR-020**: The system MUST read the portal URL from an environment variable
- **FR-021**: The success, loading, and error states MUST meet WCAG 2.1 AA accessibility standards
- **FR-022**: The scanning engine files MUST be self-hosted — CDN delivery is not acceptable in production
- **FR-023**: Stored form images MUST be private — direct URL access without a valid signed token MUST be refused. Any access to a stored image MUST use a time-limited signed access token generated on demand
- **FR-024**: Once a scan has succeeded in the current session, back-navigation MUST return the shopper to the success confirmation screen — the scan-ready state MUST NOT be re-exposed via browser history
- **FR-025**: On upload failure (any cause), the system MUST show a localised error message and a "Try again" button — no automatic retry must be attempted; the shopper initiates any retry
- **FR-026**: If the scanning engine fails to load, the system MUST show a localised friendly message with no retry button — the scanner MUST NOT attempt to launch
- **FR-027**: The scanner MUST launch automatically once the engine is ready and the license is valid — no button tap or pre-scan instruction screen is shown on the SvelteKit page. If pre-scan instructions are required in future, the scanning engine's built-in introduction screen is the appropriate mechanism
- **FR-028**: Before launching the scanner, the system MUST check whether a successful scan record already exists for the form reference. If one exists, the scanner MUST NOT launch and the shopper MUST be shown a localised message informing them the form has already been scanned — no retry button is shown

### Key Entities *(include if feature involves data)*

- **Scan Attempt**: An audit record of a single scan event. Contains: form reference, process name, outcome (success/failure), failure reason (if failed), image storage URL (if successful), timestamp
- **Form Image**: The captured JPEG image of the A4 tax-free form. Named by form reference and capture timestamp, stored in environment-scoped cloud object storage
- **Form Reference**: A unique identifier for the physical tax-free form, carried in the JWT token embedded in the QR code URL

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A shopper with a well-lit A4 form can complete a scan from camera open to success confirmation in under 90 seconds
- **SC-002**: Every scan attempt — success or failure — results in an audit record in the database within 5 seconds of the attempt concluding
- **SC-003**: All 7 named scanner error types produce a distinct, language-appropriate error message visible to the shopper within 3 seconds of the error occurring
- **SC-004**: The scanner guidance text appears in the shopper's selected language for all 10 supported languages — 100% language coverage
- **SC-005**: A cancelled scan returns the shopper to the ready state with no error shown, in under 1 second
- **SC-006**: The success confirmation page meets WCAG 2.1 AA contrast and accessibility requirements — verified by automated accessibility audit
- **SC-007**: The Planet brand palette is applied consistently across all scanner UI elements — verified by visual comparison with the palette specification
- **SC-008**: Scanning engine files load from self-hosted storage in all production environments — 0 CDN requests in production
- **SC-009**: Stored form images are not publicly accessible — a direct request to the storage URL without a valid signed token returns an authorisation error
- **SC-010**: If a successful scan record exists for the form reference, the scanner does not launch and a localised "already scanned" message is visible within 3 seconds of page load

## Assumptions

- Shoppers have completed language selection before arriving at the form scan page (Iteration 2 prerequisite)
- The form scan page URL contains a valid JWT with a form reference (`ref`) claim — token validation is handled by the existing route guard
- Shoppers are using a device with a working rear-facing camera
- The scanning engine supports all 10 required languages natively via localisation configuration
- Cloud object storage (Azurite locally, Azure Blob Storage in deployed environments) is available and configured before deployment. Storage containers are configured with private access — no public blob access
- The database is available and the audit table exists before deployment — schema is additive only
- The scanning license key will be provided as an environment variable for each deployment environment; an empty key is acceptable for development (60-second trial mode per session)
- The Planet shopper portal URL is stable and will be provided as an environment variable
- The 10 supported languages are the same set defined in Iteration 2
- Professional translations for scanner strings will be sourced separately; machine-translated placeholder strings are acceptable for initial delivery
- The WASM scanning engine files will be copied to self-hosted static storage as part of the build process
- Form images contain personal tax data and are subject to data retention requirements; retention duration and deletion are managed by an operational policy outside the scope of this iteration — automated deletion is not in scope
- Authorised access to stored form images (e.g. for compliance review) uses a time-limited Azure SAS token generated on demand by an operations tool — in-app SAS token generation is not required by this feature. The blob container is configured with private access; the URL stored in the audit record is not directly accessible without Azure credentials

## Clarifications

### Session 2026-05-17

- Q: Should stored form images be publicly accessible or access-controlled? → A: Private with short-lived signed access token — images stored with private access; a time-limited signed URL is generated on demand for authorised access only
- Q: What does the shopper see while the image is uploading? → A: Non-interactive loading state — localised spinner and "Uploading…" message, no cancel option
- Q: What happens when the shopper taps the browser back button after a successful scan? → A: Redirect to success confirmation — the scan-ready state must not be re-exposed via browser history
- Q: How should upload failures (timeout, connectivity loss) be handled? → A: Manual retry only — show a localised error message and a "Try again" button; no automatic retry
- Q: What should the shopper see if the scanning engine itself fails to load? → A: Localised friendly message, no retry button — same pattern as license failure

### Session 2026-05-17 (continued)

- Q: What does the shopper see when they first arrive at the scan page — does the scanner open automatically or require a tap? → A: Auto-launch — the scanner opens automatically once the engine is ready and the license is valid; no button or instruction screen on the SvelteKit page. The scanning engine's built-in introduction screen is available if pre-scan instructions are needed in a future iteration
- Q: How long should form images and audit records be retained, and is automated deletion in scope? → A: Out of scope — retention managed by operational policy; images contain personal data subject to retention requirements but automated deletion is not part of this iteration
- Q: Is a shopper permitted to scan the same form reference more than once? → A: Block and inform — if a successful scan already exists for the form reference, the scanner must not launch; the shopper sees a localised message that the form has already been scanned
