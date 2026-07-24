# Research: Project Foundation & Shared Infrastructure

**Feature**: 001-tax-free-shopper-platform  
**Phase**: 0 — Pre-design unknowns resolved  
**Date**: 2026-05-13

---

## 1. pnpm Workspaces vs npm/yarn Workspaces

**Decision**: pnpm workspaces  
**Rationale**: pnpm's strict symlink-based node_modules prevents phantom dependency access
(a package cannot accidentally use a dependency it didn't declare). This is important in a
monorepo where `packages/frontend` and `packages/api` must have cleanly isolated dependency
trees. pnpm install is also faster than npm for multi-package repos due to its content-addressed
store.  
**Alternatives considered**: npm workspaces (no strict isolation), yarn workspaces (requires
separate tool), Turborepo (adds build graph complexity — not needed for two packages).

---

## 2. Fastify vs Express for the Backend API

**Decision**: Fastify  
**Rationale**: Fastify provides built-in JSON schema validation via
`@fastify/type-provider-typebox`, which eliminates a separate validation library for FR-008/FR-012.
Its plugin system maps one-to-one with the Single Responsibility Principle: auth, rate limiting,
and route handlers each live in a separate plugin. TypeScript support is first-class. Fastify is
consistently 2–3× faster than Express in benchmarks — relevant for the ≤500ms p95 goal.  
**Alternatives considered**: Express (no built-in validation; less idiomatic TypeScript),
Hono (edge-first; Node.js server story less mature).

---

## 3. JWT Library and Algorithm

**Decision**: `jsonwebtoken` with HS256  
**Rationale**: `jsonwebtoken` is the de facto standard for Node.js JWT handling and has stable
TypeScript types (`@types/jsonwebtoken`). HS256 (HMAC SHA-256) is appropriate for a
server-to-server scenario where the same service both signs and verifies tokens — asymmetric
algorithms (RS256) are only needed when a third party must verify without access to the secret.
The `JWT_SECRET` is enforced at startup to be ≥32 characters (256 bits), making brute-force
infeasible.  
**Alternatives considered**: `jose` library (more modern, supports ECDSA/EdDSA), RS256 (would
require key-pair management — unnecessary overhead for an internal signing secret).

---

## 4. CSS Custom Properties vs Tailwind

**Decision**: CSS custom properties only  
**Rationale**: The constitution mandates no external UI framework. CSS custom properties provide
all required design token functionality (colour, spacing, typography, radius) with zero
dependencies and zero build-step involvement. They are inheritable across Svelte component
boundaries without any tooling. WCAG 2.1 AA contrast is verifiable directly against the token
values.  
**Alternatives considered**: Tailwind CSS (adds PostCSS build step and class-name coupling;
violates "no external UI framework" constraint).

---

## 5. Cookie Consent Storage

**Decision**: `localStorage` key `planet_cookie_consent` with values `"accepted"` / `"declined"`  
**Rationale**: `localStorage` persists across page reloads within the same origin, satisfying the
requirement that the banner is not shown again within the same session. It is universally
supported on the target browser matrix. A simple string value is sufficient — no complex
serialisation needed.  
**Alternatives considered**: `sessionStorage` (cleared on tab close — banner would reappear);
server-side session cookie (adds backend round-trip and CSRF surface for a UI-only preference).

---

## 6. Rate Limiting Strategy

**Decision**: Per-API-key rate limiting — 100 req/min sustained, burst 500 — via
`@fastify/rate-limit` plugin  
**Rationale**: `@fastify/rate-limit` integrates natively with Fastify's plugin system, supports
per-key stores via a custom `keyGenerator`, and adds minimal overhead. The burst allowance of 500
accommodates batch form-printing scenarios (e.g. a print run generating 200–300 QR codes in a
short window) while still protecting against key misuse.  
**Alternatives considered**: Infrastructure-level rate limiting (e.g. Azure API Management) —
acceptable long-term but not available in this iteration before Azure deployment is configured;
global rate limit — does not isolate misbehaving callers.

---

## 7. System Font Stack vs Web Font

**Decision**: System sans-serif stack — no web font dependency  
**Rationale**: The brand token clarification confirmed "system sans-serif clean weight". A system
font stack (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif`)
renders instantly (zero additional network request), looks native on iOS and Android, and requires
no GDPR font-loading consent consideration. Consistent with the minimalist brand aesthetic.  
**Alternatives considered**: DM Sans via Google Fonts (additional network request; introduces
GDPR third-party font-loading concern; rejected in favour of system font per clarified brief).

---

## Resolved Unknowns Summary

| Unknown | Resolution |
|---------|-----------|
| Monorepo tooling | pnpm workspaces |
| Backend framework | Fastify with `@fastify/type-provider-typebox` |
| JWT library and algorithm | `jsonwebtoken`, HS256 |
| Styling approach | CSS custom properties, system font stack |
| Cookie consent storage | `localStorage` key `planet_cookie_consent` |
| Rate limiting | `@fastify/rate-limit`, per-key, 100/min burst 500 |
| Web font | None — system sans-serif stack |

**All NEEDS CLARIFICATION items resolved. Phase 1 design may proceed.**
