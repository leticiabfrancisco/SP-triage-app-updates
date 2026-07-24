# Spec: Tax Free Shopper — Project Foundation & Shared Infrastructure

## Overview

Planet provides tax-free issuing solutions for international shoppers. This project is a series of mobile-first web experiences triggered by QR codes that guide shoppers through different tax-free processes. This first iteration establishes the complete foundation that all subsequent iterations build upon — the monorepo structure, shared design system, security infrastructure, and core API primitives. No shopper-facing process flows are delivered in this iteration.

## Goals

- Establish a working monorepo containing the SvelteKit frontend and Node.js backend
- Implement a shared, accessible, brand-aligned design system
- Build the JWT signing and validation infrastructure that secures all QR code flows
- Expose the QR code generation API endpoint used by Planet's printing and kiosk systems
- Deliver shared UI components (error page, cookie consent banner, GDPR footer) used across all processes
- Ensure all unit and integration tests pass

## Non-Goals

- No shopper-facing process pages (form scan, kiosk flows) — those come in later iterations
- No language selection page — that is iteration 2
- No analytics integration — that is iteration 6
- No deployment to Azure — that is handled separately

---

## User Stories

### US-01: QR Code Generation (Internal API Consumer)

**As a** Planet system (e.g. form printing system),
**I want to** call an API endpoint with process context and expiry details,
**So that** I receive a signed, tamper-proof QR code URL to embed in the QR code.

**Acceptance Criteria:**
- The endpoint accepts `process`, relevant context fields, and an `expiry` value
- It returns a fully-formed signed URL containing a JWT token
- The JWT payload is not human-readable in the URL
- The JWT is signed with a server-held secret and cannot be tampered with
- Requests missing required fields return a 400 error with a clear message
- The endpoint is not publicly accessible (requires an internal API key header)

---

### US-02: JWT Validation (Internal Middleware)

**As a** SvelteKit page or API route,
**I want to** validate an incoming JWT token from a URL parameter,
**So that** I can confirm the token is authentic, unexpired, and contains valid process context before rendering any page.

**Acceptance Criteria:**
- Valid tokens pass validation and expose their decoded payload
- Expired tokens are rejected with a clear error state
- Tampered tokens are rejected
- Missing tokens are rejected
- Validation logic is shared between frontend and backend — not duplicated

---

### US-03: Generic Error Page

**As a** shopper who arrives with an invalid, expired, or tampered QR code link,
**I want to** see a clear, friendly error message in a well-designed page,
**So that** I understand the link cannot be used without being shown any technical detail.

**Acceptance Criteria:**
- A single generic error message is shown regardless of the specific failure reason
- The page is branded (Planet black and white minimalist style)
- The page is fully accessible (WCAG 2.1 AA)
- The page is responsive and mobile-first
- No technical error detail (token structure, error codes) is exposed to the shopper
- The page renders correctly on the supported browser/device matrix (iOS/Android, Safari/Chrome latest 2 versions)

---

### US-04: Cookie Consent Banner

**As a** shopper visiting any page,
**I want to** be shown a cookie consent banner on my first visit,
**So that** I can choose whether to allow analytics tracking before any tracking fires.

**Acceptance Criteria:**
- The banner appears on first load on all pages
- The banner offers accept and decline options
- Analytics tracking does not fire until the shopper accepts
- The consent preference is stored and the banner is not shown again on subsequent visits within the same session
- The banner is accessible (keyboard navigable, screen reader compatible)
- The banner matches the Planet minimalist brand style

---

### US-05: GDPR Compliance Footer

**As a** shopper on any page,
**I want to** be able to access Planet's Privacy Policy and Terms & Conditions,
**So that** I can understand how my data is used and what I have agreed to.

**Acceptance Criteria:**
- A footer with links to Privacy Policy and Terms & Conditions is present on all pages
- The links open in a new tab
- The footer is accessible and keyboard navigable
- The footer is part of the shared layout and does not need to be added per-page
- Placeholder URLs are acceptable in this iteration (real URLs provided later)

---

### US-06: Shared Design System

**As a** developer building subsequent iterations,
**I want to** have a shared set of design tokens, base components, and typography,
**So that** all pages are visually consistent without re-implementing styles each time.

**Acceptance Criteria:**
- CSS custom properties (variables) define the full colour palette (black, white, greys), typography scale, spacing scale, and border radius
- A base button component exists in accessible and styled form
- A base card/container component exists
- All components meet WCAG 2.1 AA colour contrast requirements
- The design system is documented in a README within the design system directory
- Components are importable by any SvelteKit page or layout

---

## Constraints

- Frontend: SvelteKit with TypeScript
- Backend: Node.js with TypeScript (Express or Fastify)
- Token security: JWT using the `jsonwebtoken` library
- Styling: CSS custom properties — no external UI framework (Tailwind, Bootstrap, etc.)
- Accessibility: WCAG 2.1 AA across all components and pages
- Browser support: Safari and Chrome (latest 2 versions) on iOS and Android; Chrome on desktop for kiosk
- Brand: Black and white, minimalist, consistent with Retail Hub Direct aesthetic
- Tests: Vitest for unit tests, Supertest for API integration tests

---

## Review & Acceptance Checklist

- [ ] Monorepo structure is established with frontend and backend packages
- [ ] QR generation endpoint accepts valid requests and returns signed URLs
- [ ] QR generation endpoint rejects invalid/incomplete requests with 400
- [ ] JWT validation middleware correctly validates, rejects expired, and rejects tampered tokens
- [ ] Generic error page renders correctly on mobile (iOS Safari, Android Chrome)
- [ ] Generic error page exposes no technical detail
- [ ] Cookie consent banner appears on first load and gates analytics
- [ ] GDPR footer present on all pages with correct links
- [ ] Design system CSS variables defined and documented
- [ ] All shared components meet WCAG 2.1 AA
- [ ] All unit tests pass
- [ ] All integration tests pass
