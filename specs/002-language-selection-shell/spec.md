# Feature Specification: Language Selection Shell

**Feature Branch**: `002-language-selection-shell`
**Created**: 2026-05-15
**Status**: Draft
**Input**: User description: "Tax Free Shopper — Language Selection Shell: shared entry point for all QR code scans, JWT token validation, language selection page, routing to process page with language and token preserved."

## Clarifications

### Session 2026-05-15

- Q: What are the recognised process values in the JWT payload allowlist? → A: form-scan and kiosk-verification (note: research confirmed the API type uses `kiosk-verification`, not `kiosk`)
- Q: Should the landing page implement rate limiting on invalid token attempts? → A: Infrastructure-level (reverse proxy / CDN); application makes no changes
- Q: What should happen when the JWT validation service itself throws an unexpected runtime error? → A: Redirect to /error; same as invalid token, no technical detail shown
- Q: Does the JWT token contain shopper personal data requiring a GDPR notice on this page? → A: No PII; token contains operational claims only (process, expiry, session/merchant identifiers)
- Q: What specific network speed does "standard mobile connection" mean for the SC-002 2-second load target? → A: Slow 3G (~400 kbps)

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Token Validation and Error Handling (Priority: P1)

A shopper scans a Planet tax-free QR code and arrives at the landing page. The page immediately validates the JWT token in the URL. If the token is missing, invalid, expired, or tampered with, the shopper is redirected to the error page. If valid, the decoded payload is available to drive routing. This is the security and correctness gate for the entire system.

**Why this priority**: Every shopper interaction flows through this page. A missing or broken validation would result in blank pages or uncontrolled errors across all processes.

**Independent Test**: Can be fully tested by requesting the landing page with no token, an invalid token, an expired token, and a valid token — verifying redirect vs. language page for each case — without any language selection or routing logic in place.

**Acceptance Scenarios**:

1. **Given** a shopper requests `/?t=` (empty token), **When** the server processes the request, **Then** the shopper is redirected to `/error`
2. **Given** a shopper requests `/` with no `t` parameter, **When** the server processes the request, **Then** the shopper is redirected to `/error` via a server-side redirect
3. **Given** a shopper requests `/?t=invalid-token`, **When** the server validates the token, **Then** the shopper is redirected to `/error`
4. **Given** a shopper requests `/?t=expired-token`, **When** the server validates the token, **Then** the shopper is redirected to `/error`
5. **Given** a shopper requests `/?t=valid-token`, **When** the server validates the token, **Then** the language selection page is rendered with the decoded payload accessible

---

### User Story 2 - Language Selection Page Display (Priority: P2)

A shopper with a valid token arrives at the language selection page. The page presents a clean, accessible layout: the Planet logo at the top, a heading and subheading, a card with a globe icon and an 8-button language grid, and a "Show more" section revealing additional languages. The layout is mobile-first and accessible to WCAG 2.1 AA standards.

**Why this priority**: This is the core interface that every shopper interacts with. It must be correct before routing can be tested end-to-end.

**Independent Test**: Can be fully tested by rendering the page with a valid token and verifying all visual elements, all 8 initial language buttons, the "Show more" expansion, and accessibility properties — without needing the routing behaviour to be implemented.

**Acceptance Scenarios**:

1. **Given** a valid token, **When** the page loads, **Then** the Planet logo appears at the top of the page
2. **Given** a valid token, **When** the page loads, **Then** a heading reads "Get your Tax Free form" and a subheading reads "Quick and easy refunds for international shoppers"
3. **Given** a valid token, **When** the page loads, **Then** a card displays a globe icon, "Select your language" label, and exactly 8 language buttons in a grid (English, 简体中文, 繁體中文, 한국어, العربية, Português, Español, हिन्दी)
4. **Given** a valid token, **When** the shopper taps "Show more languages", **Then** at least 2 additional languages (Français, 日本語) are revealed
5. **Given** a valid token, **When** the page loads, **Then** the background is `#F5F5F5`, cards are `#FFFFFF`, and buttons are outlined (white fill, black border, black text)
6. **Given** a valid token, **When** the page loads on a mobile viewport, **Then** the layout is fully responsive and readable
7. **Given** a valid token, **When** the page is audited, **Then** it meets WCAG 2.1 AA compliance

---

### User Story 3 - Language Selection and Routing (Priority: P3)

A shopper taps a language button and is immediately navigated to the correct process page. The URL reflects their chosen language code, the process from the JWT payload, and the original token — all preserved exactly.

**Why this priority**: Completes the end-to-end shopper flow. Depends on the page display (P2) being correct first.

**Independent Test**: Can be fully tested by tapping each language button on the displayed page and verifying that the resulting URL matches the pattern `/{lang}/{process}?t={jwt}` for each language code.

**Acceptance Scenarios**:

1. **Given** a valid token containing a recognised process, **When** the shopper taps "English", **Then** the browser navigates to `/en/{process}?t={jwt}` immediately
2. **Given** a valid token containing process `form-scan`, **When** the shopper taps "한국어", **Then** the browser navigates to `/ko/form-scan?t={jwt}`
3. **Given** a valid token containing an unrecognised process value, **When** the shopper taps any language, **Then** the shopper is redirected to `/error`
4. **Given** a valid token, **When** any language button is tapped, **Then** navigation occurs immediately with no confirmation step
5. **Given** a valid token, **When** navigation occurs, **Then** the `t` parameter in the destination URL is identical to the received token

---

### User Story 4 - Right-to-Left Language Support (Priority: P4)

A shopper selects Arabic and the page layout flips to right-to-left, making the experience feel natural in their language.

**Why this priority**: An accessibility and internationalisation enhancement that depends on language selection routing (P3) being in place.

**Independent Test**: Can be tested by selecting Arabic and verifying the `dir="rtl"` attribute is set on the `<html>` element and the layout adapts before the shopper reaches the next page.

**Acceptance Scenarios**:

1. **Given** a valid token, **When** the shopper selects Arabic (العربية), **Then** `dir="rtl"` is set on the `<html>` element before navigation
2. **Given** a valid token, **When** the shopper selects any non-Arabic language, **Then** `dir="ltr"` is used
3. **Given** `dir="rtl"` is active, **When** the language selection card is rendered, **Then** the card layout adapts correctly under RTL — language button text is right-aligned, the "Show more" toggle chevron appears on the left side, and the language grid columns read right-to-left

---

### Edge Cases

- What happens when the JWT payload contains an unrecognised `process` value? → Redirect to `/error`
- What happens when the `t` parameter contains a valid JWT that has been tampered with (signature mismatch)? → Redirect to `/error`
- What happens when the `t` parameter is present but contains only whitespace? → Treated as missing; redirect to `/error`
- What happens if a shopper navigates directly to `/` after their token has expired? → Redirect to `/error`
- What happens if the "Show more" section is toggled open and the shopper then selects a language from the expanded list? → Routing behaves identically to the initial grid
- What happens if the JWT validation service itself throws an unexpected runtime error (not a token issue, but a server-side failure)? → Redirect to `/error`; no technical detail exposed

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST validate the `t` JWT query parameter on the server side before rendering the language selection page
- **FR-002**: The system MUST redirect to `/error` via a server-side redirect when `t` is absent, empty, invalid, tampered with, expired, or when token validation fails due to an unexpected runtime error
- **FR-003**: The system MUST NOT expose technical error details (stack traces, JWT structure, error codes) to the shopper
- **FR-004**: The system MUST display a language selection page with the Planet logo, heading, subheading, globe icon, and language button grid when the token is valid
- **FR-005**: The language grid MUST initially display exactly 8 languages: English (`en`), Simplified Chinese (`zh-Hans`), Traditional Chinese (`zh-Hant`), Korean (`ko`), Arabic (`ar`), Portuguese (`pt`), Spanish (`es`), Hindi (`hi`)
- **FR-006**: The system MUST provide a "Show more languages" expandable section revealing at minimum French (`fr`) and Japanese (`ja`)
- **FR-007**: Each language button label MUST be displayed in its native script
- **FR-008**: Tapping a language button MUST navigate immediately (no confirmation) to `/{lang}/{process}?t={jwt}` where `lang` is the ISO 639-1 code, `process` is read from the decoded JWT payload, and `t` is the original token value preserved exactly
- **FR-009**: If the process value in the JWT payload is not one of the recognised values (`form-scan`, `kiosk-verification`), the system MUST redirect to `/error`
- **FR-010**: The system MUST set `dir="rtl"` on the `<html>` element when Arabic is selected, and `dir="ltr"` for all other languages
- **FR-011**: The page MUST be fully responsive and mobile-first
- **FR-012**: The page MUST meet WCAG 2.1 AA accessibility standards
- **FR-013**: The visual design MUST use background `#F5F5F5`, white (`#FFFFFF`) cards, and outlined buttons (white fill, black border, black text)
- **FR-014**: The Planet logo (`·P` wordmark) MUST appear at both the top and bottom of the page
- **FR-015**: All existing Iteration 1 tests MUST continue to pass

### Key Entities

- **JWT Token**: The encoded token passed as the `t` query parameter. Contains operational claims only: `process` (identifies the tax-free process type), `exp` (expiry), and optionally session or merchant identifiers. Contains no shopper PII. Must be validated server-side using the existing JWT service.
- **Language**: A supported display language with a native-script label, an ISO 639-1 code (with script subtag where needed: `zh-Hans`, `zh-Hant`), and a text direction (`ltr` or `rtl`). Belongs to either the initial grid or the expanded list.
- **Process Route**: The destination URL constructed from `/{lang}/{process}?t={jwt}`. The `process` segment comes from the decoded JWT payload. The recognised values are `form-scan` and `kiosk-verification`; any other value redirects to `/error`.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every shopper who arrives with a missing, invalid, or expired token reaches the error page — 0% reach the language selection page without a valid token
- **SC-002**: Every shopper who arrives with a valid token sees the language selection page rendered completely within 2 seconds on a slow 3G network (~400 kbps)
- **SC-003**: All 8 initial language buttons are visible without scrolling on iOS Safari and Android Chrome at their default viewport sizes
- **SC-004**: Tapping a language button results in navigation to the correct URL within 300 milliseconds — no perceptible delay
- **SC-005**: The page achieves a WCAG 2.1 AA audit score with zero critical violations
- **SC-006**: 100% of Iteration 1 tests continue to pass after this iteration's code is merged

---

## Assumptions

- The JWT service from Iteration 1 is already implemented and available in the monorepo; this iteration reuses it without modification
- The error page from Iteration 1 is the target for all token failure redirects; no new error page is created
- The cookie consent banner and GDPR footer from Iteration 1 are already present in the shared layout and will appear on the language selection page automatically
- The `process` claim in the JWT payload is a short string identifier; the recognised values for this iteration are `form-scan` and `kiosk-verification`, maintained in the application configuration allowlist
- Token validation uses symmetric JWT signing (matching the existing JWT service implementation)
- The language list is static for this iteration; dynamic or CMS-driven language management is out of scope
- French and Japanese are the only two "Show more" languages for this iteration; the section structure should support future additions
- No analytics events are emitted in this iteration
- Second-scan prevention (replay attack protection) is out of scope for this iteration
- The JWT token contains no shopper PII; no additional GDPR data processing notice is required on the language selection page beyond the existing GDPR footer in the shared layout
- Rate limiting against invalid token enumeration is enforced at the infrastructure level (reverse proxy or CDN); the application does not implement per-IP or per-request throttling
