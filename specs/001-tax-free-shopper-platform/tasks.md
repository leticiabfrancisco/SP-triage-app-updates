---
description: "Task list for Project Foundation & Shared Infrastructure"
---

# Tasks: Project Foundation & Shared Infrastructure

**Input**: Design documents from `/specs/001-tax-free-shopper-platform/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/ ✓

**Tests**: Per the constitution (Principle II: Test-First), tests are **MANDATORY** and MUST be
written before implementation. Tests MUST be confirmed failing before any implementation task
begins.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing
of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Exact file paths are included in every task description

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Monorepo scaffold and tooling — no production code yet. Must complete before any
user story work begins.

- [X] T001 Initialise pnpm workspace monorepo: create `pnpm-workspace.yaml`, root `package.json` with `workspaces` field, root `README.md`
- [X] T002 Scaffold `packages/frontend` SvelteKit + TypeScript app: run `pnpm create svelte@latest packages/frontend` and select TypeScript, ESLint, Vitest options
- [X] T003 Scaffold `packages/api` Fastify + TypeScript package: create `packages/api/package.json`, `tsconfig.json`, `src/server.ts` entry point
- [X] T004 [P] Add root-level shared dev scripts to `package.json`: `pnpm test`, `pnpm --filter frontend dev`, `pnpm --filter api dev`
- [X] T005 [P] Create `packages/api/.env.example` and `packages/frontend/.env.example` with all required variable names and placeholder values
- [X] T006 [P] Configure ESLint and Prettier at monorepo root with shared rules for both packages
- [X] T007 Add `packages/api` dependencies: `fastify`, `@fastify/type-provider-typebox`, `@fastify/rate-limit`, `jsonwebtoken`, `@types/jsonwebtoken`
- [X] T008 Add `packages/frontend` dependencies: none beyond SvelteKit scaffold defaults

**Checkpoint**: `pnpm install` from root succeeds; `pnpm --filter api dev` and `pnpm --filter frontend dev` both start without errors.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T010 Create `packages/frontend/src/routes/+layout.svelte` shell: renders `<slot />` only — consent and footer slots added in US4/US5
- [X] T011 Create `packages/frontend/src/routes/+layout.server.ts`: reads JWT `t` param from URL and passes to page data (returns `null` if absent — validation in US2)
- [X] T012 [P] Configure Vitest in `packages/api/vite.config.ts` and `packages/frontend/vite.config.ts`
- [X] T013 [P] Configure Supertest in `packages/api` — add `supertest` and `@types/supertest` as dev dependencies

**Checkpoint**: Both packages build. Vitest runs (zero tests, zero failures). Layout renders an empty page.

---

## Phase 3: User Story 1 — Shared Design System (Priority: P1) 🎯 MVP

**Goal**: Deliver the CSS design tokens and base Button/Card components that every subsequent
page and component depends on.

**Independent Test**: Import `tokens.css` into a blank page; render `<Button>` and `<Card>` →
confirm brand colours, spacing, WCAG 2.1 AA contrast. Run `design-system.test.ts`.

### Tests for User Story 1 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write these tests, run them, confirm they FAIL,
> then begin implementation tasks below.

- [X] T014 [P] [US1] Write `packages/frontend/tests/unit/design-system.test.ts`: test Button renders with correct ARIA role, fires onClick, and Card renders slot content — all assertions MUST fail before T015–T019

### Implementation for User Story 1

- [X] T015 [US1] Create `packages/frontend/src/lib/design-system/tokens.css` with all CSS custom properties from plan.md (colour, typography, spacing, radius, transitions)
- [X] T016 [US1] Import `tokens.css` in `packages/frontend/src/app.css` so tokens are globally available
- [X] T017 [P] [US1] Create `packages/frontend/src/lib/design-system/Button.svelte`: primary/secondary variants, keyboard support, focus-visible ring, ARIA role — uses design tokens only
- [X] T018 [P] [US1] Create `packages/frontend/src/lib/design-system/Card.svelte`: container with `--color-surface` background, `--color-border` border, `--space-6` padding — accepts default slot
- [X] T019 [US1] Create `packages/frontend/src/lib/design-system/README.md`: document all tokens, component usage examples, WCAG 2.1 AA compliance notes

**Checkpoint**: `pnpm --filter frontend test` passes all design-system tests. Visual review confirms brand colours, spacing, and WCAG 2.1 AA contrast on Button and Card.

---

## Phase 4: User Story 2 — JWT Signing and Validation Infrastructure (Priority: P2)

**Goal**: Deliver the JWT service (sign + verify), API key middleware, rate limiting, QR
generation endpoint, client-side decode helper, and all tests covering the security contract.

**Independent Test**: Call `POST /api/qr/generate` with valid payload → get signed URL →
verify token in URL is authentic. Tamper → confirm rejection. Run `jwt.service.test.ts` and
`qr-generate.test.ts`.

### Tests for User Story 2 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write these tests, confirm they FAIL, then implement.

- [X] T020 [P] [US2] Write `packages/api/tests/unit/jwt.service.test.ts`: sign returns valid JWT; verify returns correct payload; throws `TokenExpiredError` on expired; throws `JsonWebTokenError` on tampered; throws on empty string — all MUST fail before T024
- [X] T021 [P] [US2] Write `packages/api/tests/integration/qr-generate.test.ts`: all 11 scenarios from plan.md test plan (200 form-scan, 200 kiosk, 400 missing process, 400 invalid process, 400 past expiry, 400 missing form_id, 400 missing kiosk_id, 401 no key, 401 wrong key, 429 rate exceeded, JWT payload round-trip) — all MUST fail before T025
- [X] T022 [P] [US2] Write `packages/frontend/tests/unit/jwt-validate.test.ts`: decodes valid JWT; returns null for malformed string; does NOT verify signature — all MUST fail before T028

### Implementation for User Story 2

- [X] T023 [US2] Add JWT_SECRET startup guard in `packages/api/src/server.ts`: throw at boot if `JWT_SECRET` env var is absent or shorter than 32 characters
- [X] T024 [US2] Create `packages/api/src/services/jwt.service.ts`: implement `signToken` and `verifyToken` using `jsonwebtoken` HS256 — single responsibility, no route or HTTP concerns
- [X] T025 [US2] Create `packages/api/src/middleware/auth.ts`: Fastify preHandler that reads `x-api-key` header, returns 401 if absent or not matching `INTERNAL_API_KEY` env var
- [X] T026 [US2] Create `packages/api/src/schemas/qr-generate.schema.ts`: Fastify/TypeBox JSON schemas for `FormScanRequest`, `KioskRequest`, and `QrGenerateResponse` matching `contracts/qr-generate.json`
- [X] T027 [US2] Create `packages/api/src/routes/qr/generate.ts`: `POST /api/qr/generate` route — applies auth middleware, rate limit (100/min per key, burst 500), validates body via schema, calls `jwt.service.signToken`, returns `{ url }` — no JWT logic inline
- [X] T028 [P] [US2] Create `packages/frontend/src/lib/jwt/validate.ts`: `decodeToken(token: string): QrPayload | null` — base64 decode only, no signature verification, returns null on any parse error
- [X] T029 [US2] Register the QR route and `@fastify/rate-limit` plugin in `packages/api/src/server.ts`

**Checkpoint**: All 11 integration tests and all unit tests in `jwt.service.test.ts` and `jwt-validate.test.ts` pass. `pnpm --filter api test` green.

---

## Phase 5: User Story 3 — Generic Error Page (Priority: P3)

**Goal**: Deliver the shopper-facing error page that all JWT validation failures route to,
with correct brand, no technical detail, and WCAG 2.1 AA accessibility.

**Independent Test**: Navigate to `/error` → confirm generic message, Planet brand, no token
detail. Simulate each JWT failure state → confirm all route here. Verify at 320px viewport.

### Tests for User Story 3 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write these tests, confirm they FAIL, then implement.

- [X] T030 [P] [US3] Write `packages/frontend/tests/unit/error-page.test.ts`: page renders a heading and message; page contains no string matching "JWT", "token", "error code", or stack trace patterns; page renders within 320px viewport without overflow — all MUST fail before T031

### Implementation for User Story 3

- [X] T031 [US3] Create `packages/frontend/src/routes/error/+page.svelte`: generic "link is no longer valid" message, Planet logo placeholder, uses design tokens — no technical detail, WCAG 2.1 AA heading structure
- [X] T032 [US3] Update `packages/frontend/src/routes/+layout.server.ts`: redirect to `/error` when JWT `t` param is missing, expired, or tampered (call `verifyToken` server-side; catch all `JsonWebTokenError` subtypes)
- [X] T033 [US3] Verify error page is responsive: test at 320px, 375px, 428px, 768px viewports — no horizontal scroll at any width

**Checkpoint**: All three JWT failure states (missing, expired, tampered) route to `/error`. Page passes WCAG check. `design-system.test.ts` still green.

---

## Phase 6: User Story 4 — Cookie Consent Banner (Priority: P4)

**Goal**: Deliver the GDPR-compliant cookie consent banner that gates analytics, stored in
`localStorage`, present on every page via the root layout.

**Independent Test**: Fresh browser session → banner visible on load → accept → banner gone,
`planet_cookie_consent = "accepted"` in localStorage → decline path stores `"declined"`,
no analytics fires.

### Tests for User Story 4 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write these tests, confirm they FAIL, then implement.

- [X] T034 [P] [US4] Write `packages/frontend/tests/unit/cookie-consent.test.ts` (already scaffolded in T020 stub — fill full assertions now): banner renders when no consent flag set; accept stores `"accepted"` and hides banner; decline stores `"declined"` and hides banner; banner absent when flag already set; both buttons keyboard-activatable — all MUST fail before T035

### Implementation for User Story 4

- [X] T035 [US4] Create `packages/frontend/src/lib/components/CookieConsent.svelte`: reads `planet_cookie_consent` from `localStorage` on mount; shows accept/decline buttons if unset; on accept stores `"accepted"` and dispatches event; on decline stores `"declined"`; uses design tokens; keyboard navigable; WCAG 2.1 AA
- [X] T036 [US4] Add `<CookieConsent />` to `packages/frontend/src/routes/+layout.svelte` so it appears on every page

**Checkpoint**: `cookie-consent.test.ts` passes. Banner appears on fresh session, disappears after choice, correct `localStorage` value written.

---

## Phase 7: User Story 5 — GDPR Compliance Footer (Priority: P5)

**Goal**: Deliver the shared footer with Privacy Policy and Terms & Conditions links, present
automatically on every page via the root layout.

**Independent Test**: Load any page → footer present at bottom → both links present, open in
new tab, keyboard navigable.

### Tests for User Story 5 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY (Constitution II: Test-First)**: Write these tests, confirm they FAIL, then implement.

- [X] T037 [P] [US5] Write `packages/frontend/tests/unit/gdpr-footer.test.ts`: footer renders Privacy Policy link; footer renders Terms & Conditions link; both links have `target="_blank"` and `rel="noopener noreferrer"`; both links are keyboard-focusable — all MUST fail before T038

### Implementation for User Story 5

- [X] T038 [US5] Create `packages/frontend/src/lib/components/GdprFooter.svelte`: Privacy Policy and Terms & Conditions links with `target="_blank" rel="noopener noreferrer"`; uses placeholder URLs (configurable via env); uses design tokens; keyboard navigable; WCAG 2.1 AA
- [X] T039 [US5] Add `<GdprFooter />` to `packages/frontend/src/routes/+layout.svelte` so it appears on every page automatically

**Checkpoint**: `gdpr-footer.test.ts` passes. Footer visible on all pages. Both links open in new tab.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Final validation, documentation, and quality gates across all user stories.

- [X] T040 [P] Run full test suite: `pnpm test` from repo root — all unit and integration tests MUST pass with zero failures
- [X] T041 [P] Run linter across all packages: `pnpm lint` — zero errors or warnings
- [X] T042 Validate error page, consent banner, and GDPR footer at 320px, 375px, 428px, and 768px viewports in iOS Safari and Android Chrome (manual or Playwright snapshot)
- [X] T043 [P] Verify all design system components pass WCAG 2.1 AA colour contrast check (automated via axe-core or manual against token values)
- [X] T044 [P] Update root `README.md` with project overview, prerequisite versions, setup steps, and link to `quickstart.md`
- [X] T045 Run quickstart.md smoke test end-to-end: `pnpm install` → start api + frontend → curl QR generate endpoint → confirm 200 response with valid JWT URL

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 completion — BLOCKS all user stories
- **Phase 3 (US1 — Design System)**: Depends on Phase 2 — no dependency on other user stories
- **Phase 4 (US2 — JWT)**: Depends on Phase 2 — no dependency on US1 (different packages)
- **Phase 5 (US3 — Error Page)**: Depends on Phase 4 (JWT validation must exist to route failures) and Phase 3 (design tokens needed)
- **Phase 6 (US4 — Cookie Consent)**: Depends on Phase 3 (design tokens); independent of US2/US3
- **Phase 7 (US5 — GDPR Footer)**: Depends on Phase 3 (design tokens); independent of US2/US3/US4
- **Phase 8 (Polish)**: Depends on all phases complete

### User Story Dependencies

- **US1 (Design System)**: Start after Phase 2 — independent of all other stories
- **US2 (JWT)**: Start after Phase 2 — independent of US1 (api package only)
- **US3 (Error Page)**: Start after US1 AND US2 complete
- **US4 (Cookie Consent)**: Start after US1 — independent of US2/US3
- **US5 (GDPR Footer)**: Start after US1 — independent of US2/US3/US4

### Within Each User Story

- Tests MUST be written and confirmed FAILING before implementation begins (Constitution II)
- All `[P]` tasks within a phase can be worked on in parallel
- US1 and US2 can proceed in parallel (different packages, no shared dependencies)
- US4 and US5 can proceed in parallel after US1

### Parallel Opportunities

```
Phase 1 → Phase 2 → US1 ──────────────────────────────→ US3 → Polish
                  ↘ US2 ──────────────────────────────↗
                  ↘ US4 (after US1 design tokens ready)
                  ↘ US5 (after US1 design tokens ready)
```

---

## Parallel Example: User Story 1 + User Story 2

```bash
# Terminal 1 — US1 design system
# T014: write design-system.test.ts → confirm FAIL
# T015–T019: implement tokens, Button, Card, README

# Terminal 2 — US2 JWT (independent, different package)
# T020–T022: write jwt.service.test.ts, qr-generate.test.ts, jwt-validate.test.ts → confirm FAIL
# T023–T029: implement jwt.service.ts, auth.ts, schemas, generate route, validate.ts
```

---

## Implementation Strategy

**MVP scope**: Phase 1 + Phase 2 + US1 (design system) — delivers a working monorepo with brand
foundation that any subsequent iteration can build on.

**Increment 2**: Add US2 (JWT) — enables secure QR code generation and validation.

**Increment 3**: Add US3 (Error Page) — first shopper-facing output; completes the security
safety net.

**Increments 4+**: US4 and US5 (Cookie Consent, GDPR Footer) — GDPR compliance; can be
delivered in parallel or sequentially.
