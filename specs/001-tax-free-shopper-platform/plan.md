# Implementation Plan: Project Foundation & Shared Infrastructure

**Branch**: `001-tax-free-shopper-platform` | **Date**: 2026-05-13 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/001-tax-free-shopper-platform/spec.md`

## Summary

Establish the complete monorepo foundation for the Tax Free Shopper platform. This iteration
delivers the pnpm workspaces monorepo structure, a Planet-branded SvelteKit frontend with shared
design system and layout components, a Fastify backend with JWT signing and QR code generation,
and GDPR-compliant shared UI (cookie consent, footer, error page). No shopper-facing process pages
are built here — all subsequent iterations consume the infrastructure created in this one.

## Technical Context

**Language/Version**: TypeScript 5.x; Node.js 20 LTS  
**Primary Dependencies**: SvelteKit (latest stable), Fastify (latest stable), jsonwebtoken (latest stable)  
**Storage**: N/A — no persistent database in this iteration; JWT secrets and API keys via environment variables  
**Testing**: Vitest (unit), Supertest (API integration)  
**Target Platform**: Mobile web (iOS Safari, Android Chrome — latest 2 versions); Chrome desktop for kiosk  
**Project Type**: Monorepo — mobile-first web app (SvelteKit) + REST API (Fastify)  
**Performance Goals**: QR generation endpoint ≤500ms p95; JWT validation ≤50ms  
**Constraints**: WCAG 2.1 AA on all components; no external UI framework (CSS custom properties only); files ≤150 lines  
**Scale/Scope**: Foundation iteration — 1 API endpoint, 1 error page, 2 shared components, 1 design system

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

- [x] **I. SOLID Design** — Each file has a single named responsibility: `jwt.service.ts` signs
  and verifies only; `auth.ts` checks the API key only; `generate.ts` handles the route only;
  each Svelte component owns one UI concern. No concrete dependencies cross boundaries.
- [x] **II. Test-First** — All unit and integration tests are listed in the Test Plan section
  before any implementation tasks exist. Each test has an explicit failing state defined.
- [x] **III. Simplicity** — pnpm workspaces (no Turborepo), Fastify built-in schema validation
  (no extra validation library), CSS custom properties (no UI framework). Every choice is the
  simplest option that satisfies the requirement.
- [x] **IV. File Size Discipline** — No file in the planned structure is expected to exceed 150
  lines. The JWT service, route handler, auth middleware, and each Svelte component each own a
  single concern and will comfortably fit within the limit.
- [x] **V. Deliberate Design** — Monorepo layout, JWT payload schema, API contract, design
  tokens, environment variable strategy, and test plan are all documented in this plan before
  any tasks are generated.

## Project Structure

### Documentation (this feature)

```text
specs/001-tax-free-shopper-platform/
├── plan.md         # This file
├── research.md     # Phase 0 output
├── data-model.md   # Phase 1 output
├── quickstart.md   # Phase 1 output
├── contracts/      # Phase 1 output
└── tasks.md        # Phase 2 output (/speckit.tasks — NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
packages/
├── frontend/                          # SvelteKit app
│   ├── src/
│   │   ├── lib/
│   │   │   ├── design-system/
│   │   │   │   ├── tokens.css         # CSS custom properties
│   │   │   │   ├── Button.svelte      # Base button component
│   │   │   │   ├── Card.svelte        # Base card/container component
│   │   │   │   └── README.md          # Design system documentation
│   │   │   ├── components/
│   │   │   │   ├── CookieConsent.svelte
│   │   │   │   └── GdprFooter.svelte
│   │   │   └── jwt/
│   │   │       └── validate.ts        # Client-side JWT decode (no verify)
│   │   ├── routes/
│   │   │   ├── +layout.svelte         # Root layout — consent + footer
│   │   │   ├── +layout.server.ts
│   │   │   └── error/
│   │   │       └── +page.svelte       # Generic error page
│   │   └── app.css                    # Global styles, imports tokens.css
│   ├── tests/
│   │   └── unit/
│   │       ├── jwt-validate.test.ts
│   │       ├── cookie-consent.test.ts
│   │       └── design-system.test.ts
│   ├── svelte.config.js
│   ├── vite.config.ts
│   └── package.json
│
└── api/                               # Fastify backend
    ├── src/
    │   ├── routes/
    │   │   └── qr/
    │   │       └── generate.ts        # POST /api/qr/generate
    │   ├── middleware/
    │   │   └── auth.ts                # Internal API key validation
    │   ├── services/
    │   │   └── jwt.service.ts         # Sign + verify JWT logic
    │   ├── schemas/
    │   │   └── qr-generate.schema.ts  # Fastify request/response schemas
    │   └── server.ts
    ├── tests/
    │   ├── unit/
    │   │   └── jwt.service.test.ts
    │   └── integration/
    │       └── qr-generate.test.ts
    └── package.json

pnpm-workspace.yaml
package.json                           # Root — shared scripts and dev tooling
README.md
```

**Structure Decision**: Two-package pnpm workspace (`packages/frontend`, `packages/api`).
Frontend and backend are independently deployable. No shared package in this iteration — the
JWT validation logic in `packages/frontend/src/lib/jwt/validate.ts` is intentionally a
client-side decode-only variant; server-side verification lives solely in `packages/api`.

## Design System

### CSS Custom Properties (`tokens.css`)

```css
:root {
  /* Colour */
  --color-background: #F5F5F5;
  --color-surface:    #FFFFFF;
  --color-text:       #000000;
  --color-border:     #E5E5E5;
  --color-grey-400:   #a3a3a3;
  --color-grey-700:   #404040;

  /* Typography — system sans-serif, no web font dependency */
  --font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
                 Helvetica, Arial, sans-serif;
  --font-size-xs:   0.75rem;
  --font-size-sm:   0.875rem;
  --font-size-base: 1rem;
  --font-size-lg:   1.125rem;
  --font-size-xl:   1.25rem;
  --font-size-2xl:  1.5rem;
  --font-size-3xl:  1.875rem;

  /* Spacing */
  --space-1:  0.25rem;
  --space-2:  0.5rem;
  --space-3:  0.75rem;
  --space-4:  1rem;
  --space-6:  1.5rem;
  --space-8:  2rem;
  --space-12: 3rem;
  --space-16: 4rem;

  /* Border radius */
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 1rem;

  /* Transitions */
  --transition-fast: 150ms ease;
  --transition-base: 250ms ease;
}
```

### Base Components

**Button.svelte** — primary and secondary variants, full keyboard support, ARIA roles,
focus-visible ring. Accepts `variant`, `disabled`, and `on:click`.

**Card.svelte** — container with consistent padding (`--space-6`), border (`--color-border`),
and background (`--color-surface`) using design tokens. Accepts a default slot.

## JWT Design

### Payload Schema

```typescript
// Base — required for all processes
interface BasePayload {
  process: 'form-scan' | 'kiosk-verification';
  ref:     string;   // unique form or claim reference
  exp:     number;   // Unix timestamp
}

// Process-specific extension: kiosk-verification
interface KioskPayload extends BasePayload {
  process:         'kiosk-verification';
  airport:         string;
  location:        string;
  kiosk_id:        string;
  qr_instance_id:  string;
}

type QrPayload = BasePayload | KioskPayload;
```

### `jwt.service.ts` interface

```typescript
function signToken(payload: Omit<QrPayload, 'exp'>, expiry: string): string
// Signs with HS256 using JWT_SECRET env var (min 32 chars enforced at startup)
// expiry: ISO date string or duration string (e.g. '30d')

function verifyToken(token: string): QrPayload
// Returns decoded payload on success
// Throws TokenExpiredError | JsonWebTokenError on failure
```

### Client-side decode (`validate.ts`)

Decodes (does NOT verify) a JWT string to extract payload fields for UI rendering. Signature
verification always occurs server-side to prevent bypass.

## API Contract

### `POST /api/qr/generate`

Full schema documented in [contracts/qr-generate.json](contracts/qr-generate.json).

**Headers**: `x-api-key: {INTERNAL_API_KEY}`, `Content-Type: application/json`

**Rate limit**: 100 req/min per API key, burst 500; excess → 429.

**Responses**: 200 `{ url: string }` | 400 `{ error: string }` | 401 `{ error: string }` |
429 `{ error: string }`

## Environment Variables

```
# packages/api/.env
JWT_SECRET=<min 32 chars>
INTERNAL_API_KEY=<strong random key>
SHOPPER_BASE_URL=https://shopper.planet.com
PORT=3000

# packages/frontend/.env
PUBLIC_API_BASE_URL=http://localhost:3000
```

## Test Plan

All tests listed here MUST be written and confirmed failing before implementation begins
(Constitution II: Test-First).

### Unit Tests — `packages/api` (Vitest)

**`jwt.service.test.ts`**
- Signs a token → returned string is a valid three-part JWT
- Verifies a valid token → returns correct payload fields
- Throws `TokenExpiredError` on an expired token
- Throws `JsonWebTokenError` on a tampered signature
- Throws on a missing/empty token string

### Unit Tests — `packages/frontend` (Vitest)

**`jwt-validate.test.ts`**
- Decodes a valid JWT string → returns payload fields
- Returns `null` for a malformed string (does not throw)
- Does not verify signature (signature verification is server-side only)

**`cookie-consent.test.ts`**
- Banner renders when no consent flag is set
- Accept stores `"accepted"` under `planet_cookie_consent` and hides banner
- Decline stores `"declined"` and hides banner without enabling analytics
- Banner does not render when consent flag is already set

**`design-system.test.ts`**
- Button renders with correct ARIA role and is keyboard activatable
- Button fires `on:click` handler when activated
- Card renders default slot content correctly

### Integration Tests — `packages/api` (Supertest)

**`qr-generate.test.ts`**
- Valid `form-scan` payload → 200, URL containing a JWT
- Valid `kiosk-verification` payload → 200, URL containing a JWT
- JWT in returned URL decodes to contain submitted context fields
- Missing `process` field → 400
- Invalid `process` value → 400
- Past `expiry` date → 400
- Missing `form_id` for `form-scan` → 400
- Missing `kiosk_id` for `kiosk-verification` → 400
- No `x-api-key` header → 401
- Wrong `x-api-key` value → 401
- Exceeding rate limit → 429

## Complexity Tracking

No constitution violations. All choices are the simplest option satisfying each requirement:

| Decision | Simpler Alternative Considered | Rejected Because |
|----------|-------------------------------|-----------------|
| Two packages (frontend + api) | Single package | Frontend and backend have separate deployment targets and dependency trees; mixing them would couple release cycles |
| Per-API-key rate limiting | No rate limiting | Compromised API key would allow unbounded token generation; burst allowance preserves batch printing use case |
