# Feature Specification: Project Foundation & Shared Infrastructure

**Feature Branch**: `001-tax-free-shopper-platform`
**Created**: 2026-05-12
**Status**: Draft

## Overview

Planet provides tax-free issuing solutions for international shoppers. This project delivers a
series of mobile-first web experiences triggered by QR codes that guide shoppers through different
tax-free processes. This first iteration establishes the complete foundation that all subsequent
iterations build upon — the monorepo structure, shared design system, JWT security infrastructure,
and core API primitives. No shopper-facing process flows are delivered in this iteration.

## User Scenarios & Testing *(mandatory)*

This iteration serves two audiences: developers who will build subsequent process flows, and
Planet's internal systems (form printing, kiosk) that need to generate signed QR code URLs.
All six stories below are independently deliverable slices of that foundation.

---

### User Story 1 - Shared Design System (Priority: P1)

A developer building any subsequent iteration imports shared CSS design tokens and base UI
components rather than re-implementing styles from scratch. Every page in the project automatically
inherits the Planet brand — black and white minimalist — without per-page style work.

**Why this priority**: Every other user story in this iteration and all future iterations depend
on the design system. It is the shared foundation; nothing else should be built without it.

**Independent Test**: Import the design system into a blank SvelteKit page → render a button and
a card component → confirm they use the correct colours, typography, and spacing. Verify colour
contrast meets WCAG 2.1 AA. Delivers standalone value as the reusable component library.

**Acceptance Scenarios**:

1. **Given** the design system is installed, **When** a developer imports the base button
   component, **Then** it renders with correct Planet brand colours, typography, and spacing
   without any additional CSS.
2. **Given** any component from the design system, **When** its foreground and background colours
   are checked, **Then** they meet WCAG 2.1 AA contrast ratio requirements.
3. **Given** a developer needs a new page, **When** they apply the shared layout, **Then** the
   GDPR footer and cookie consent slot are automatically included.
4. **Given** a change to a design token (e.g. primary colour), **When** it is updated in one
   place, **Then** all components that reference that token reflect the change without individual
   edits.

---

### User Story 2 - JWT Signing and Validation Infrastructure (Priority: P2)

Planet's internal systems can call an API to generate a signed QR code URL for a given process.
Any SvelteKit page or API route can then validate that URL's token and know it is authentic,
unexpired, and structurally correct before rendering anything to a shopper.

**Why this priority**: The JWT infrastructure is the security backbone of every QR code flow in
the project. No shopper-facing page can be built safely without it.

**Independent Test**: Call the QR generation endpoint with valid inputs → receive a signed URL →
pass that URL's token to the validation middleware → confirm it passes. Then tamper with the token
→ confirm it is rejected. These two pieces together are independently testable and deliver the
full security contract.

**Acceptance Scenarios**:

1. **Given** a valid request containing the base fields (`process`, `ref`, `exp`) and any
   required process-specific context fields, **When** the QR generation endpoint is called,
   **Then** it returns a fully-formed URL containing a signed JWT whose payload is not
   human-readable.
1a. **Given** a kiosk-verification request containing `process: "kiosk-verification"`, `ref`,
   `exp`, `airport`, `location`, `kiosk_id`, and `qr_instance_id`, **When** the endpoint is
   called, **Then** all seven fields are present in the validated JWT payload.
2. **Given** a request missing a required field, **When** the endpoint is called, **Then** it
   returns a 400 response with a clear error message identifying the missing field.
3. **Given** a request without the internal API key header, **When** the endpoint is called,
   **Then** it returns a 401 response and does not generate a token.
4. **Given** a valid signed JWT in a URL, **When** the validation middleware processes it,
   **Then** it passes and exposes the decoded payload to the page or route.
5. **Given** a JWT whose signature has been tampered with, **When** the validation middleware
   processes it, **Then** it is rejected.
6. **Given** a JWT whose `expiry` has passed, **When** the validation middleware processes it,
   **Then** it is rejected with an expired-token error state.
7. **Given** a URL with no JWT parameter, **When** the validation middleware processes it,
   **Then** it is rejected with a missing-token error state.

---

### User Story 3 - Generic Error Page (Priority: P3)

A shopper who arrives via an invalid, expired, or tampered QR code link sees a clear, friendly
error page that tells them the link cannot be used, without exposing any technical detail.

**Why this priority**: Once JWT validation is in place, the error page is the first shopper-facing
output of the project and the safety net for all future token failures.

**Independent Test**: Trigger each failure state (invalid token, expired token, missing token) →
confirm all three route to the same generic error page → confirm no technical detail (token
structure, error codes, stack traces) is visible → confirm the page is readable on a 375px
mobile screen.

**Acceptance Scenarios**:

1. **Given** any JWT validation failure, **When** the shopper is routed to the error page,
   **Then** they see a single, friendly message with no mention of tokens, JWT, or error codes.
2. **Given** the error page, **When** a screen reader is used, **Then** the page is fully
   navigable and the error message is announced correctly (WCAG 2.1 AA).
3. **Given** a 320px wide mobile viewport, **When** the error page renders, **Then** all content
   is visible and no horizontal scrolling is required.
4. **Given** the error page, **When** its visual design is reviewed, **Then** it uses only Planet
   brand colours and typography from the shared design system.

---

### User Story 4 - Cookie Consent Banner (Priority: P4)

A shopper visiting any page for the first time sees a cookie consent banner that lets them choose
whether to allow analytics tracking. No tracking fires until they accept.

**Why this priority**: GDPR compliance is a legal requirement. The banner must be in the shared
layout before any analytics capability is added in later iterations.

**Independent Test**: Open any page in a fresh browser session → confirm the banner appears →
click accept → confirm preference is stored and banner does not reappear → open a new page in the
same session → confirm banner is absent. Then repeat with a fresh session and click decline →
confirm no analytics calls are made.

**Acceptance Scenarios**:

1. **Given** a shopper visits any page for the first time, **When** the page loads, **Then** a
   cookie consent banner is visible before any analytics tracking fires.
2. **Given** the banner is shown, **When** the shopper accepts, **Then** their preference is
   stored and the banner is not shown again within the same session.
3. **Given** the banner is shown, **When** the shopper declines, **Then** no analytics tracking
   fires for the remainder of the session.
4. **Given** the banner, **When** navigated using only a keyboard, **Then** both accept and
   decline options are reachable and activatable without a mouse.
5. **Given** the banner, **When** reviewed against the design system, **Then** it matches the
   Planet minimalist brand style.

---

### User Story 5 - GDPR Compliance Footer (Priority: P5)

A shopper on any page can access Planet's Privacy Policy and Terms & Conditions from a footer
that is automatically present on every page via the shared layout.

**Why this priority**: A legal requirement that must be present before any shopper-facing page
goes live. Low implementation effort once the shared layout exists.

**Independent Test**: Load any page → confirm the footer is present → confirm both links are
present, labelled correctly, and open in a new tab. Verify the footer is keyboard navigable.

**Acceptance Scenarios**:

1. **Given** any page in the project, **When** it renders, **Then** a footer containing links to
   the Privacy Policy and Terms & Conditions is visible at the bottom.
2. **Given** a footer link, **When** the shopper taps or clicks it, **Then** it opens in a new
   browser tab.
3. **Given** the footer, **When** navigated using only a keyboard, **Then** both links are
   focusable and activatable.
4. **Given** the shared layout, **When** a new page is added, **Then** the footer is included
   automatically without any additional code on the page.

---

### Edge Cases

- What happens when the QR generation endpoint receives an `expiry` value in the past?
- What if the internal API key is rotated — are existing tokens still valid until their own
  expiry?
- What if a shopper's browser blocks cookies entirely — does the consent banner handle this
  gracefully?
- What if a design token value fails contrast requirements after an update?
- What happens if the Privacy Policy or Terms URL is not yet configured (placeholder behaviour)?

## Requirements *(mandatory)*

### Functional Requirements

**Monorepo & Project Structure**

- **FR-001**: The repository MUST be structured as a pnpm workspaces monorepo containing a
  SvelteKit frontend package and a Node.js backend package at defined paths.
- **FR-002**: Both packages MUST use TypeScript throughout.
- **FR-002a**: The monorepo MUST use pnpm as its package manager; npm and yarn MUST NOT be used.

**Shared Design System**

- **FR-003**: The design system MUST define CSS custom properties for the complete colour palette,
  typography scale, spacing scale, and border radius. The required colour tokens are:
  - `--color-background`: `#F5F5F5` (page background)
  - `--color-surface`: `#FFFFFF` (card and surface backgrounds)
  - `--color-text`: `#000000` (primary text)
  - `--color-border`: `#E5E5E5` (borders and dividers)
  Typography MUST use the system sans-serif stack with clean weight (no decorative or serif
  typefaces); no web font dependency is introduced.
- **FR-004**: The design system MUST provide a base button component and a base card/container
  component, both styled and accessible.
- **FR-005**: All design system components MUST meet WCAG 2.1 AA colour contrast requirements.
- **FR-006**: The design system MUST be documented in a README within its directory.
- **FR-007**: All design system components MUST be importable by any SvelteKit page or layout.

**JWT Security Infrastructure**

- **FR-008**: The backend MUST expose a QR code generation endpoint that accepts a JWT payload
  and returns a fully-formed signed URL. All tokens MUST include the base fields: `process`
  (string enum identifying the process type), `ref` (unique form or claim reference), and `exp`
  (Unix timestamp expiry). Process-specific context fields are additionally required per process
  type: the `kiosk-verification` process MUST include `airport`, `location`, `kiosk_id`, and
  `qr_instance_id`.
- **FR-009**: The JWT payload MUST NOT be human-readable in the generated URL.
- **FR-010**: JWTs MUST be signed with a server-held secret; the signing secret MUST NOT be
  hardcoded in source code.
- **FR-011**: The QR generation endpoint MUST require an internal API key header; requests without
  it MUST be rejected with a 401 response.
- **FR-011a**: The QR generation endpoint MUST enforce per-API-key rate limiting of 100 requests
  per minute with a burst allowance of 500 requests. Requests exceeding the limit MUST receive a
  429 response. Each API key is rate-limited independently so that a misbehaving caller does not
  affect others.
- **FR-012**: Requests to the QR generation endpoint that are missing required fields MUST receive
  a 400 response with a message identifying the missing field.
- **FR-013**: JWT validation MUST NOT be duplicated. The backend MUST perform full signature
  verification using `verifyToken`. The frontend MAY decode the token payload without verifying
  the signature (client-side read-only access). These are intentionally different functions;
  the prohibition is against parallel re-implementation of the same verification logic.
- **FR-014**: The validation middleware MUST reject expired, tampered, and missing tokens and
  expose a distinct error state for each.

**Error Page**

- **FR-015**: Any JWT validation failure MUST route the shopper to a generic error page.
- **FR-016**: The error page MUST NOT expose token structure, error codes, or any technical detail
  to the shopper. Specifically, the rendered page MUST NOT contain the strings "JWT", "token",
  any numeric error code, or any stack trace.
- **FR-017**: The error page MUST be fully accessible (WCAG 2.1 AA) and responsive from 320px
  to 1024px wide.

**Cookie Consent Banner**

- **FR-018**: A cookie consent banner MUST appear on first visit to any page before any analytics
  tracking fires.
- **FR-019**: Analytics tracking MUST NOT fire until the shopper has accepted via the banner.
  *Note: No analytics integration exists in this iteration. This requirement establishes a gating
  contract that iteration 6 MUST honour when analytics are introduced.*
- **FR-020**: The shopper's consent preference MUST be stored in `localStorage` so the banner
  is not shown again across visits.
- **FR-021**: The banner MUST be keyboard navigable and screen reader compatible.

**GDPR Footer**

- **FR-022**: A footer with links to the Privacy Policy and Terms & Conditions MUST be present on
  every page via the shared layout.
- **FR-023**: Footer links MUST open in a new tab.
- **FR-024**: The footer MUST be part of the shared layout so it is included automatically on
  every page.

### Key Entities

- **Signed QR URL**: A fully-formed URL containing a JWT token. Generated by the backend API,
  embedded in a printed or displayed QR code, and validated on every page load.
- **JWT Token**: A compact, signed token encoding process context and expiry. Base fields:
  `process` (string enum), `ref` (unique form/claim reference), `exp` (Unix timestamp). Extended
  for kiosk-verification with: `airport`, `location`, `kiosk_id`, `qr_instance_id`. The security
  primitive linking a physical QR code to a specific process and time window.
- **Design Token**: A named CSS custom property representing a single design decision (colour,
  spacing, typeface). The single source of truth for brand consistency across all pages.
- **Consent Preference**: The shopper's accept/decline decision stored in the browser session,
  controlling whether analytics tracking is permitted.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The QR generation endpoint returns a signed URL in under 500ms for 95% of requests
  under normal load.
- **SC-002**: JWT validation completes in under 50ms so that page render is not meaningfully
  delayed.
- **SC-003**: 100% of design system components pass WCAG 2.1 AA automated contrast checks.
- **SC-004**: The error page, cookie consent banner, and GDPR footer render correctly on iOS
  Safari and Android Chrome (latest 2 versions) at 320px, 375px, 428px, and 768px viewports.
- **SC-005**: All unit tests and integration tests pass with zero failures before the iteration
  is considered complete.
- **SC-006**: A developer can scaffold a new SvelteKit page using the shared layout and have the
  correct brand, footer, and consent banner in place with no additional configuration.

## Clarifications

### Session 2026-05-13

- Q: What fields does the JWT payload contain? → A: Base fields for all processes: `process`
  (string enum), `ref` (unique form/claim reference), `exp` (Unix timestamp expiry). The
  `kiosk-verification` process additionally requires: `airport`, `location`, `kiosk_id`,
  `qr_instance_id`.
- Q: What monorepo tooling manages the frontend and backend packages? → A: pnpm workspaces.
- Q: Which Node.js web framework is used for the backend? → A: Fastify.
- Q: What are the brand colour and typography tokens for the design system? → A: Background
  `#F5F5F5`, surface/card `#FFFFFF`, text `#000000`, border `#E5E5E5`; typography: system
  sans-serif stack, clean weight.
- Q: What rate limiting applies to the QR generation endpoint? → A: Per API key — 100
  requests/minute sustained, burst of 500; callers exceeding the limit receive 429.

## Assumptions

- Frontend: SvelteKit with TypeScript.
- Backend: Node.js with TypeScript using Fastify.
- Monorepo tooling: pnpm workspaces.
- JWT library: `jsonwebtoken`.
- Styling: CSS custom properties only — no external UI framework (no Tailwind, Bootstrap, etc.).
- Browser support: Safari and Chrome (latest 2 versions) on iOS and Android; Chrome on desktop
  for kiosk scenarios.
- Brand: Background `#F5F5F5`, surface/card `#FFFFFF`, text `#000000`, border `#E5E5E5`.
  Typography: system sans-serif stack, clean weight. Minimalist, consistent with Retail Hub
  Direct aesthetic.
- Testing: Vitest for unit tests; Supertest for API integration tests.
- The signing secret and internal API key are provided via environment variables; neither is
  hardcoded.
- Placeholder URLs for Privacy Policy and Terms & Conditions are acceptable in this iteration;
  real URLs will be provided before any iteration goes to production.
- No shopper-facing process pages (form scan, kiosk flows, language selection) are delivered in
  this iteration — those are iterations 2 and beyond.
- No analytics integration — that is iteration 6.
- No deployment to Azure — handled separately outside this specification.
