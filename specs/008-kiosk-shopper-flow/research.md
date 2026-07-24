# Research: Kiosk Shopper Flow

**Feature**: 008-kiosk-shopper-flow  
**Date**: 2026-05-28  
**Status**: Complete — all NEEDS CLARIFICATION resolved

---

## Decision 1: Database Client Pattern

**Decision**: Use the existing `pool` export from `packages/api/src/db/db.ts` via `pool.query()`.

**Rationale**: The project's only DB client is a `pg.Pool` instance exported as `pool`. All existing DB access uses `pool.query()` directly. No ORM or query builder is in use.

**Alternatives considered**: Introducing a typed query wrapper — rejected (YAGNI; adds complexity for a single-table INSERT).

**Usage in presence.service.ts**:
```typescript
import { pool } from '../db/db.js';
// ...
await pool.query('INSERT INTO proof_of_presence ...', [airport, kiosk_id, location, qr_instance_id]);
```

---

## Decision 2: Internal API Authentication

**Decision**: Reuse the existing `requireApiKey` middleware from `packages/api/src/middleware/auth.ts`. The middleware reads `process.env.INTERNAL_API_KEY` and validates the `x-api-key` request header.

**Rationale**: The middleware already exists and is the established project pattern for internal API key auth. Using it for the presence endpoint requires zero new code. The spec clarification named `PRESENCE_API_KEY` as the env var — this was a conceptual name (a shared API key for an internal call). The implementation satisfies that intent using the already-provisioned `INTERNAL_API_KEY`. Introducing a second, functionally identical key would violate Principle III (Simplicity).

**Alternatives considered**: New `PRESENCE_API_KEY` env var — rejected (creates a second secret with identical semantics; no security benefit for a same-deployment internal call).

**Usage in record.ts**:
```typescript
import { requireApiKey } from '../../middleware/auth.js';
// registered as preHandler on the route
fastify.post('/api/presence/record', { preHandler: requireApiKey }, handler);
```

**SvelteKit side** (`+page.server.ts`): `INTERNAL_API_KEY` imported from `$env/static/private`.

---

## Decision 3: SvelteKit Environment Variable Access

**Decision**: Use `$env/dynamic/private` for `INTERNAL_API_KEY` and `API_BASE_URL` in `+page.server.ts`.  These are server-only values and must never reach the browser.

**Correction (post-implementation)**: This decision originally specified `$env/static/private`, but the shipped `+page.server.ts` uses `$env/dynamic/private` (matching `tasks.md` T011, which explicitly calls for `$env/dynamic/private` "matching existing codebase convention for testability"). Static private env vars are inlined at build time, which makes them awkward to override per-test; the dynamic variant is read at runtime, matching how the rest of the API/frontend boundary is tested elsewhere in the codebase.

**Rationale**: SvelteKit enforces module privacy for both `$env/static/private` and `$env/dynamic/private` — neither is exposed to client bundles. The existing `+page.server.ts` already uses `$lib/jwt/validate` which is server-only. `$env/dynamic/private` is read at runtime, which is required for the existing test setup that mocks env vars per test.

**Alternatives considered**: `$env/static/private` — rejected (values are inlined at build time, which conflicts with the existing test convention of setting env vars per test at runtime).

---

## Decision 4: PUBLIC_PORTAL_URL Startup Validation

**Decision**: Add a `src/hooks.server.ts` file to the frontend package that checks `PUBLIC_PORTAL_URL` at server startup. If the variable is absent, the hook throws an error that prevents any request from being served.

**Rationale**: The spec clarification (Q5) requires "fail at build/startup time." The existing process shell reads `PUBLIC_PORTAL_URL` via `$env/dynamic/public` with a fallback — this fallback behaviour predates this feature (form-scan) and cannot be removed without broader impact. The `hooks.server.ts` `handle` function runs before any page load and is the correct SvelteKit extension point for server-startup validation.

**Alternatives considered**:
- `$env/static/public` import in KioskNextSteps.svelte — would fail at build time, but requires changing how the process shell reads the env var; creates inconsistency with existing form-scan path.
- Leave existing fallback — rejected (violates FR-017 and spec clarification Q5 decision).

**Implementation**:
```typescript
// src/hooks.server.ts
import { env } from '$env/dynamic/public';
import type { Handle } from '@sveltejs/kit';

if (!env.PUBLIC_PORTAL_URL) {
  throw new Error('PUBLIC_PORTAL_URL env var must be set');
}

export const handle: Handle = async ({ event, resolve }) => resolve(event);
```

---

## Decision 5: Database Migration Numbering

**Decision**: Next migration is `002_create_proof_of_presence.sql`.

**Rationale**: Only one migration file exists in the project: `001_create_scans_table.sql`. The next sequential number is `002`.

**Note**: The iteration-5 base plan referenced `003_` — this was incorrect; that plan assumed a `002` migration that does not exist in the codebase.

---

## Decision 6: JWT Decode vs. Verify in Root Page Load

**Decision**: Use the existing `decodeToken` function from `$lib/jwt/validate`. Do not switch to `verifyToken`.

**Rationale**: The current `+page.server.ts` uses `decodeToken` (decode without re-verification). The JWT was already validated when the QR code was generated. `decodeToken` extracts the payload without re-running signature verification. This is the established project pattern. Switching to `verifyToken` would be an undiscussed scope change.

---

## Decision 7: Observability — Structured Logs + Log-Based Counters

**Decision**: Emit structured JSON log entries with an `outcome` field set to `'recorded'`, `'timed_out'`, or `'errored'` for every proof of presence attempt. Use the existing Fastify pino logger. No separate metrics library.

**Rationale**: Fastify is initialised with `logger: true` (pino). Structured JSON log entries with a consistent `outcome` field can be counted by any log aggregation tool (Datadog, CloudWatch, Loki, etc.), making SC-001 verifiable without adding a metrics library dependency. The spec clarification said "metric counters" — log-based counting satisfies this at the current scale without new infrastructure (Principle III).

**Log shape**:
```json
{ "level": "info", "component": "proof-of-presence", "outcome": "recorded", "airport": "LHR", "kiosk_id": "K-007" }
{ "level": "warn", "component": "proof-of-presence", "outcome": "timed_out" }
{ "level": "error", "component": "proof-of-presence", "outcome": "errored", "err": "..." }
```

**Alternatives considered**: Prometheus `prom-client` — rejected (no existing metrics infrastructure; adds a dependency and a `/metrics` endpoint for a single counter group).

---

## Decision 8: Data Retention — Policy Only, No Automated Deletion

**Decision**: Document the 1-year retention policy in the data model and add a code comment to the migration. Do not implement an automated deletion job in this iteration.

**Rationale**: Automated record deletion (TTL jobs, pg_cron, partitioning) is infrastructure work beyond this feature's scope. The 1-year retention requirement is correctly captured in the schema comment and data-model.md. Enforcement is deferred to the platform infrastructure team as a maintenance operation. YAGNI — no evidence that volume will require automated cleanup within the timeframe of this iteration.

**Alternatives considered**: pg_cron DELETE job — rejected (requires pg_cron extension, adds operational surface; premature at current scale).

---

## Decision 9: Promise.race Timeout Pattern

**Decision**: Use a reject-based timeout promise in `Promise.race`.

**Rationale**: A resolve-based timeout (`new Promise(resolve => setTimeout(resolve, 500))`) would silently succeed — `Promise.race` would resolve and skip the catch block even if the DB write is still in-flight, meaning the error is never logged. A reject-based timeout (`new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 500))`) correctly triggers the catch block, enabling the structured log entry with `outcome: 'timed_out'`.

---

## Decision 11: KioskNextSteps Component Design System Alignment

**Decision**: `KioskNextSteps.svelte` uses exclusively the tokens defined in `packages/frontend/src/lib/design-system/tokens.css`. The component mirrors the structure and CSS patterns of `ScanInstructions.svelte`.

**Token mapping**:

| Element | Token |
|---------|-------|
| Page background | `--color-background` |
| Button background | `--color-primary` |
| Button text | `--color-surface` |
| Heading / body text | `--color-text` |
| Focus ring | `outline: 2px solid var(--color-text)` |
| Button radius | `--radius-md` |
| Spacing | `--space-4`, `--space-6`, `--space-8` |
| Font family | `--font-family` |
| Font sizes | `--font-size-base` (body), `--font-size-2xl` (subheading), `--font-size-3xl` (h1) |

**Logo**: `<img src="/favicon.svg" alt="Planet" width="56" height="56" />` — matches `ScanInstructions.svelte`. The text mark `·P` used in the base plan is incorrect.

**Tokens that do NOT exist** (from base plan — do not use):
`--color-black`, `--color-white`, `--color-grey-*`, `--font-family-display`, `--font-family-body`, `--transition-fast`

**Layout**: `max-width: 420px; margin: 0 auto; padding: var(--space-8) var(--space-6)` — identical to `ScanInstructions`.

**Button**: `width: 100%; background: var(--color-primary); color: var(--color-surface); border: none; border-radius: var(--radius-md); font-weight: 600` — identical to `.start-btn` in `ScanInstructions`.

---

## Decision 10: UTM Parameter Construction

**Decision**: Use the browser-native `URLSearchParams` constructor in `buildPortalUrl()`.

**Rationale**: `URLSearchParams` handles percent-encoding automatically. Airport codes and kiosk IDs are alphanumeric + hyphens (no encoding needed in practice), but using `URLSearchParams` is correct by default. No manual encoding required.

---

## Decision 12: Kiosk QR Entry Point Must Route Through Root (Correction)

**Decision**: The live kiosk QR endpoint (`GET /api/kiosk/token`, from feature 006-kiosk-display-core) must return a URL pointing at the root route (`${SHOPPER_BASE_URL}?t={token}`), not directly at `/en/kiosk-verification`.

**Issue found**: `packages/api/src/routes/kiosk/token.ts` built its returned URL as `${SHOPPER_BASE_URL}/en/kiosk-verification?t={token}` — a decision made in 006, before this feature's root-load proof-of-presence recording and root-based language selection (002) existed. This caused every real kiosk QR scan to skip root entirely, so no proof of presence was ever recorded and language selection was bypassed (hardcoded to `en`). The sibling endpoint `packages/api/src/routes/qr/generate.ts` already built root-based URLs (`${SHOPPER_BASE_URL}?t={token}`) correctly.

**Rationale**: FR-001 and User Story 1 require proof of presence recording to run "before the shopper reaches language selection," which only happens in the root `+page.server.ts` load(). Any endpoint that mints a kiosk-verification JWT for shopper consumption (both `/api/qr/generate` and `/api/kiosk/token`) must produce a root-relative URL so the shopper always passes through root first.

**Fix applied**: Changed `packages/api/src/routes/kiosk/token.ts` to build `const url = \`${baseUrl}?t=${token}\`;`, matching `qr/generate.ts`. Updated `packages/api/tests/integration/kiosk-token.test.ts` to assert the corrected URL shape. `specs/006-kiosk-display-core/*` docs still describe the original (now superseded) `/en/kiosk-verification` URL format and are left as historical record.
