# Feature Specification: Kiosk Shopper Flow

**Feature Branch**: `008-kiosk-shopper-flow`  
**Created**: 2026-05-28  
**Status**: Draft  
**Input**: User description: "Kiosk Shopper Flow — proof of presence recording + next steps page + portal UTM link"

## Clarifications

### Session 2026-05-28

- Q: What authentication mechanism should the SvelteKit server use when calling the internal POST /api/presence/record endpoint? → A: Shared API key stored in a private environment variable (INTERNAL_API_KEY — reuses existing middleware; PRESENCE_API_KEY was the conceptual name during clarification, resolved to INTERNAL_API_KEY in research)
- Q: Should scanning the same QR code twice (e.g. page refresh) create two proof of presence records or be deduplicated? → A: No deduplication — every scan creates a new record
- Q: How long should proof of presence records be retained in the database? → A: 1 year
- Q: What observability is required for the presence recording step to make SC-001 verifiable? → A: Structured logs + application metric counters for each outcome (recorded, timed-out, errored)
- Q: What should happen when PUBLIC_PORTAL_URL is not set in the deployment environment? → A: Fail at build/startup time — treat missing URL as a fatal misconfiguration

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Proof of Presence Recording (Priority: P1)

When a shopper scans the rotating kiosk QR code, the system silently records that a shopper was present at that kiosk at that moment. The record is anonymous — no personal data is captured. The shopper is never delayed or shown any indication that recording is happening; if it fails or takes too long, it is logged and skipped.

**Why this priority**: This is the core audit capability of the kiosk flow. Without it, there is no verifiable record that shoppers actually visited kiosks. It must work before the shopper reaches language selection.

**Independent Test**: Can be fully tested by submitting a valid `kiosk-verification` JWT to the root route and confirming that a proof of presence row is inserted in the database — or, when the DB is unavailable, that the shopper is still redirected normally and the error is logged.

**Acceptance Scenarios**:

1. **Given** a shopper scans a kiosk QR code containing a valid `kiosk-verification` JWT, **When** the root page server load runs, **Then** a proof of presence record is written to the database containing airport, kiosk_id, location, qr_instance_id, and a server-side UTC timestamp.
2. **Given** the proof of presence DB write takes longer than 500ms, **When** the timeout expires, **Then** the shopper is redirected to language selection normally and the timeout is logged server-side.
3. **Given** the proof of presence DB write fails with an error, **When** the error is caught, **Then** the error is logged server-side and the shopper proceeds normally with no error shown.
4. **Given** two shoppers scan the same QR instance, **When** both root page loads complete, **Then** two separate proof of presence records exist with the same qr_instance_id (no deduplication — every scan is recorded independently).
5. **Given** a JWT with process other than `kiosk-verification`, **When** the root page server load runs, **Then** no proof of presence record is created.

---

### User Story 2 - Kiosk Next Steps Page (Priority: P2)

After selecting their language, a shopper who arrived via a kiosk QR code sees a friendly confirmation page telling them what to do next. The page is generic — it contains no airport name or kiosk identifier — and is shown in the shopper's chosen language.

**Why this priority**: Without a next steps page, the shopper flow has no landing destination after language selection. This is the visible deliverable that shoppers actually see.

**Independent Test**: Can be fully tested by navigating to `/{lang}/kiosk-verification?t={jwt}` with a valid JWT and confirming the page renders correctly in the specified language with all required elements present.

**Acceptance Scenarios**:

1. **Given** a shopper has selected their language and holds a `kiosk-verification` JWT, **When** they arrive at the process route, **Then** the kiosk next steps page is displayed.
2. **Given** the kiosk next steps page is displayed, **When** the page is rendered, **Then** it shows the Planet logo, a checkmark icon, the heading "You're all set" (in the selected language), the body text, and the "Open Shopper Portal" button.
3. **Given** the kiosk next steps page is displayed in French, **When** the page renders, **Then** all text content is in French.
4. **Given** the kiosk next steps page is displayed, **When** a screen reader user navigates it, **Then** all interactive elements have descriptive accessible labels and the page meets WCAG 2.1 AA.
5. **Given** the kiosk next steps page is displayed, **When** viewed on a mobile device, **Then** the layout is responsive and all elements are readable without horizontal scrolling.

---

### User Story 3 - Portal Link with UTM Parameters (Priority: P3)

The "Open Shopper Portal" button on the next steps page opens the Planet shopper portal with UTM parameters that identify the originating kiosk and airport. This enables the Planet analytics team to attribute portal sessions to specific kiosk touchpoints.

**Why this priority**: Analytics attribution is valuable but does not block the shopper journey — the shopper can reach the portal regardless. UTM parameters are an enhancement on top of the working next steps page.

**Independent Test**: Can be fully tested by inspecting the `href` of the portal button for a given JWT and confirming all four UTM parameters are present and correctly composed.

**Acceptance Scenarios**:

1. **Given** the JWT payload contains `airport=LHR` and `kiosk_id=K-007`, **When** the portal button is rendered, **Then** the link is `{PUBLIC_PORTAL_URL}?utm_source=kiosk&utm_medium=qr&utm_campaign=airport&utm_content=LHR-K-007`.
2. **Given** `PUBLIC_PORTAL_URL` is set to `https://portal.planet.com`, **When** the portal button link is constructed, **Then** the base URL is `https://portal.planet.com`.
3. **Given** the portal button is rendered, **When** a screen reader user focuses it, **Then** it has an accessible label describing that it opens the Planet shopper portal.
4. **Given** the shopper taps the portal button on mobile, **When** the link activates, **Then** it opens in the same tab.

---

### Edge Cases

- What happens when the same JWT is submitted twice (e.g. page refresh)? Two separate proof of presence records are created — there is no deduplication. The analytics team deduplicates in reporting if needed.
- What happens when the JWT is missing `kiosk_id` or `airport` fields? The proof of presence recording must fail gracefully (log + skip), and the UTM `content` parameter falls back to a safe empty or partial value rather than crashing.
- What happens when `PUBLIC_PORTAL_URL` is not set in the environment? The application MUST fail at build/startup time with a clear error message — this is a fatal misconfiguration, not a runtime degradation scenario.
- What happens when the proof of presence DB write is triggered for an expired JWT? JWT expiry validation happens before the proof of presence call, so an expired JWT is rejected before recording begins.
- What happens when a shopper navigates directly to the next steps page without a valid JWT? The existing process route guard (Iteration 2) rejects unauthenticated access.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST record proof of presence when the root page server load processes a JWT with `process === 'kiosk-verification'`
- **FR-002**: Proof of presence recording MUST be awaited with a maximum 500ms timeout — the shopper is never delayed beyond 500ms by this step
- **FR-003**: Proof of presence recording failures and timeouts MUST be logged server-side and MUST NOT be surfaced to the shopper
- **FR-004**: Each proof of presence record MUST contain: airport, kiosk_id, location, qr_instance_id, and a server-generated UTC timestamp
- **FR-005**: Proof of presence records MUST NOT contain any individual shopper identity or device information
- **FR-005a**: The internal `POST /api/presence/record` call MUST be authenticated using a shared API key supplied via the `INTERNAL_API_KEY` private environment variable (reuses the existing middleware and secret — no new secret required); requests without a valid key MUST be rejected with HTTP 401
- **FR-006**: System MUST display the kiosk next steps page for the `kiosk-verification` process after language selection
- **FR-007**: The next steps page MUST display: Planet logo, checkmark confirmation icon, localised heading, localised body text, and a localised portal button
- **FR-008**: The next steps page MUST NOT display any airport name, kiosk ID, or location-specific information
- **FR-009**: The next steps page MUST be presented in the shopper's selected language
- **FR-010**: The next steps page MUST meet WCAG 2.1 AA accessibility standards
- **FR-011**: The next steps page MUST be mobile-first and responsive
- **FR-012**: The portal button link MUST include UTM parameters: `utm_source=kiosk`, `utm_medium=qr`, `utm_campaign=airport`, `utm_content={airport}-{kiosk_id}`
- **FR-013**: The portal base URL MUST be read from the `PUBLIC_PORTAL_URL` environment variable
- **FR-014**: All new user-facing strings MUST be localised for all 10 supported languages
- **FR-015**: Proof of presence records MUST be retained for exactly 1 year from their timestamp, after which they MUST be eligible for deletion
- **FR-016**: The presence recording step MUST emit a structured log entry for every outcome with an `outcome` field set to `'recorded'`, `'timed_out'`, or `'errored'`; log levels MUST be `info` for recorded, `warn` for timed_out, `error` for errored; these log entries serve as the verifiable evidence for SC-001 and can be counted by any log aggregation tool
- **FR-017**: The application MUST fail at build/startup time with a clear error message if `PUBLIC_PORTAL_URL` is not set; runtime degradation of the portal button is not acceptable

### Key Entities *(include if feature involves data)*

- **Proof of Presence Record**: An anonymous record of a shopper scanning a kiosk QR code. Key attributes: airport (which airport), kiosk_id (which kiosk), location (physical placement description), qr_instance_id (which rotating QR instance was displayed), timestamp (when the scan occurred, server time). Contains no personal data. Retention: 1 year from timestamp.
- **Kiosk Next Steps Page**: The confirmation screen shown after language selection for the `kiosk-verification` process. Contains a portal call-to-action with UTM-attributed link.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of kiosk QR scans result in either a proof of presence record or a server-side logged failure — the shopper is never blocked or shown an error. Verified by querying structured logs for `outcome` field values (`'recorded'`, `'timed_out'`, `'errored'`); the count of all log entries across the three outcomes MUST equal the total number of kiosk scan events processed.
- **SC-002**: Proof of presence recording adds at most 500ms to the root page server load time; in practice, the average overhead is under 100ms
- **SC-003**: Shoppers see the next steps page within 2 seconds of completing language selection under normal network conditions
- **SC-004**: Portal link UTM parameters correctly identify the originating kiosk for 100% of sessions, enabling analytics attribution with no data loss
- **SC-005**: All 10 supported languages display correct translations for the 3 new strings on the next steps page
- **SC-006**: The next steps page passes automated WCAG 2.1 AA accessibility checks (via axe-core in the Vitest test suite) with zero violations

## Assumptions

- This feature builds on Iterations 1, 2, 3, 3b, 4a, and 4b — all prior infrastructure is in place
- The JWT payload for `kiosk-verification` tokens always contains `airport`, `kiosk_id`, `location`, and `qr_instance_id` fields (validated in earlier iterations)
- JWT validation and expiry checking happen before proof of presence recording — an invalid JWT never reaches the recording step
- The proof of presence API call is authenticated via the existing shared API key (`INTERNAL_API_KEY` private environment variable, reusing the `requireApiKey` middleware already present in the API); the JWT is used only to extract the payload fields
- The next steps page is intentionally generic — no personalisation or location-specific content is required
- The Planet shopper portal URL is stable and provided via `PUBLIC_PORTAL_URL` in the deployment environment; absence of this variable is treated as a fatal misconfiguration caught at build/startup time
- All 10 supported languages are already registered in the localisation system; this feature adds 3 new keys per language
- Placeholder translations (machine-translated with TODO comments) are acceptable for non-English languages pending professional translation
- The existing `[lang]/[process]/+page.svelte` routing shell correctly dispatches to per-process components
- Multiple shoppers scanning the same rotating QR instance at the same moment is a valid and expected scenario; each scan creates a separate record with no server-side deduplication
- Every endpoint that mints a `kiosk-verification` JWT for shopper consumption (`POST /api/qr/generate` and `GET /api/kiosk/token`) returns a URL pointing at the root route (`{SHOPPER_BASE_URL}?t={token}`), not directly at `/{lang}/kiosk-verification` — this is required so the shopper always passes through root's proof-of-presence recording and language selection before reaching the process route. (Corrected: `GET /api/kiosk/token`, carried over from feature 006-kiosk-display-core, originally bypassed root; fixed as part of this feature's verification.)
