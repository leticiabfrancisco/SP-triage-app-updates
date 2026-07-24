# Implementation Plan: Session Token Exchange (Token-Expiry Mid-Flow Fix)

**Branch**: `008-kiosk-shopper-flow` (docs tracked under `specs/009-session-token-exchange` — no new branch, per explicit request) | **Date**: 2026-07-15 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/009-session-token-exchange/spec.md`

## Summary

Shoppers are bounced to the error page because the same short-lived (~20s), rotating kiosk QR token is reused as the session credential for the entire flow, and `+layout.server.ts` re-validates the *original* token's `exp` on every navigation. The fix adds a one-time, server-to-server token exchange — `POST /api/session/exchange` — invoked once from the existing root `+page.server.ts` load (the shopper's single entry point for both `kiosk-verification` and `form-scan`, per `008-kiosk-shopper-flow` research). The exchange re-signs the token with an extend-only `exp` (`max(originalExp, now + SESSION_EXTEND_SECONDS)`, default 7200s), preserving every other claim, and the extended token — not the original — is what root returns and what flows into all subsequent navigation. The exchange call is bounded by a 500ms fail-open timeout (reusing the existing `Promise.race` pattern from proof-of-presence recording), and both the exchange endpoint and the existing final-validation catch block in `+layout.server.ts` are updated to log expired vs. invalid/tampered outcomes distinctly.

## Technical Context

**Language/Version**: TypeScript 5.x / Node.js 20.x

**Primary Dependencies**: SvelteKit 2.x, Svelte 4.x, Fastify 4.x, `jsonwebtoken`, `@fastify/rate-limit`, `@sinclair/typebox`, Vitest 2.x, Supertest

**Storage**: N/A — no new persisted data; the exchange is a stateless re-sign operation over the existing JWT infrastructure

**Testing**: Vitest 2.x unit + integration (frontend, with `@testing-library`/jsdom conventions already in place); Vitest 2.x + Supertest (API)

**Target Platform**: Node.js 20 server (SvelteKit SSR + Fastify API) + mobile browser client

**Project Type**: Web application — SvelteKit 2 frontend + Fastify 4 API in pnpm monorepo (existing `packages/frontend` + `packages/api`)

**Performance Goals**: Exchange call bounded by a 500ms timeout; no perceptible added delay to reaching language selection (SC-003)

**Constraints**: Fail-open on any exchange error/timeout (FR-005); extend-only — never shortens validity (FR-002, FR-011); first-party/internal-only invocation (FR-007); rate-limited (FR-008); 150-line file limit (constitution); no change to shopper-visible error page wording

**Scale/Scope**: One exchange call per shopper session (not per navigation); applies uniformly across both current process types and any future ones; 2 new/modified log sites; 1 new API endpoint

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. SOLID Design** — `session.service.ts` (extend-only computation + expired/invalid classification only), `routes/session/exchange.ts` (HTTP adapter only: auth, rate limit, schema, status-code mapping), `lib/server/session-exchange.ts` (frontend fail-open wrapper + logging only), `+page.server.ts` (thin orchestrator, unchanged responsibility), `+layout.server.ts` (validation + logging only — no new responsibility added, existing catch block extended). Each file has exactly one reason to change.
- [x] **II. Test-First** — Full Test Plan (below) written before any implementation task is generated; every listed test starts in a failing/non-existent state.
- [x] **III. Simplicity** — Reuses `verifyToken`/`signToken` (`jwt.service.ts`), `requireApiKey` middleware, the existing `Promise.race` reject-based timeout pattern, and the existing structured-log (`component`/`outcome`) convention. No new dependencies, no new persisted state, no new SvelteKit routes.
- [x] **IV. File Size Discipline** — `session.service.ts` ~50 lines; `routes/session/exchange.ts` ~45 lines; `schemas/session-exchange.schema.ts` ~20 lines; `lib/server/session-exchange.ts` ~70 lines; modified `+page.server.ts` ~70 lines (was 64); modified `+layout.server.ts` ~35 lines (was 23). All well within 150.
- [x] **V. Deliberate Design** — Architecture and data-flow decisions documented in `research.md`; entities and outcome states documented in `data-model.md`; endpoint contract in `contracts/session-exchange.json`, before any tasks are generated.

*No gate violations. No Complexity Tracking entries required.*

## Project Structure

### Documentation (this feature)

```text
specs/009-session-token-exchange/
├── plan.md                          # This file
├── research.md                      # Phase 0 output
├── data-model.md                    # Phase 1 output
├── quickstart.md                    # Phase 1 output
├── contracts/
│   └── session-exchange.json        # Phase 1 output
└── tasks.md                         # /speckit.tasks output (not created here)
```

### Source Code (repository root)

```text
packages/
├── api/
│   ├── .env.example                                   ← MODIFIED (+ SESSION_EXTEND_SECONDS)
│   └── src/
│       ├── routes/
│       │   └── session/
│       │       └── exchange.ts                        ← NEW
│       ├── schemas/
│       │   └── session-exchange.schema.ts              ← NEW
│       ├── services/
│       │   └── session.service.ts                      ← NEW
│       └── server.ts                                   ← MODIFIED (register sessionExchangeRoute)
│
└── frontend/
    └── src/
        ├── lib/
        │   └── server/
        │       └── session-exchange.ts                 ← NEW
        └── routes/
            ├── +page.server.ts                          ← MODIFIED (call exchangeSession(token) for all processes)
            └── +layout.server.ts                        ← MODIFIED (expired vs invalid logging on final validation)
```

**Structure Decision**: Option 2 (web application), matching the existing monorepo layout used by `001` through `008`. New API code follows the established `routes/{domain}/`, `services/`, `schemas/` split; new frontend code follows the established `lib/server/` split for server-only helpers.

## Test Plan

*(Listed before implementation tasks — Constitution Principle II. All tests below start failing/non-existent.)*

### API Unit Tests — `packages/api/tests/unit/session.service.test.ts` (new file)

- Extends `exp` to `now + SESSION_EXTEND_SECONDS` for a token whose original `exp` is soon (kiosk-like)
- Leaves `exp` unchanged for a token whose original `exp` already exceeds `now + SESSION_EXTEND_SECONDS` (form-scan-like) — never shortens
- Preserves all other payload fields verbatim (`process`, `ref`, and `airport`/`location`/`kiosk_id`/`qr_instance_id` for kiosk-verification)
- Classifies an expired-but-validly-signed token as `{ error: 'expired' }`
- Classifies a tampered/malformed token as `{ error: 'invalid' }`
- Reads `SESSION_EXTEND_SECONDS` from `process.env`, defaulting to `7200` when unset

### API Integration Tests — `packages/api/tests/integration/session-exchange.test.ts` (new file)

- `200` + reissued token for a valid, non-expired `kiosk-verification` token; decoded token has the same `ref`/`airport`/`location`/`kiosk_id`/`qr_instance_id`, and `exp >= now + SESSION_EXTEND_SECONDS - 1`
- `200` + unchanged `exp` for a valid `form-scan` token with a far-future expiry
- `401 { error: 'expired' }` for an expired token
- `401 { error: 'invalid' }` for a tampered token
- `400` when `token` is missing from the body
- `401 { error: 'Unauthorized' }` when `x-api-key` header is missing or wrong
- `429` when the rate limit is exceeded

### Frontend Unit Tests — `packages/frontend/tests/unit/session-exchange.test.ts` (new file)

- Returns the extended token from a `200` response
- Returns the *original* token and logs `outcome: 'skipped', reason: 'timeout'` when the call exceeds 500ms
- Returns the *original* token and logs `outcome: 'skipped', reason: 'expired'` on a `401 { error: 'expired' }` response
- Returns the *original* token and logs `outcome: 'skipped', reason: 'invalid'` on a `401 { error: 'invalid' }` response
- Returns the *original* token and logs `outcome: 'skipped', reason: 'error'` when `fetch` rejects (network error) or the response is a non-JSON/unexpected shape
- Never throws under any of the above conditions

### Frontend Integration Tests — extend `packages/frontend/tests/integration/root-route.test.ts`

- `GET /?t={valid_kiosk_token}` → `data.token` returned from `load` is the *extended* token (mocked `fetch` returns a distinct reissued token), not the original raw param
- `GET /?t={valid_form_scan_token}` → exchange is invoked for form-scan too (not just kiosk-verification), confirming FR-003/uniform application
- Exchange is invoked exactly once per `load` call (no duplicate calls per navigation)
- When the mocked exchange call fails/times out, `data.token` falls back to the original raw token and the existing redirect/process behaviour is unaffected

### Frontend Unit Tests — extend `packages/frontend/tests/unit/layoutServer.test.ts`

- An expired-but-validly-signed token still redirects to `/error` (existing behaviour, unchanged) and triggers a `console.warn` with `component: 'session-validation', reason: 'expired'`
- A tampered token still redirects to `/error` (existing behaviour, unchanged) and triggers a `console.error` with `component: 'session-validation', reason: 'invalid'`

**Checkpoint**: All tests above pass; `pnpm --filter api test` and `pnpm --filter frontend test` are green with no skipped tests before this feature is considered complete.

## Complexity Tracking

> No entries — Constitution Check has no violations requiring justification.
