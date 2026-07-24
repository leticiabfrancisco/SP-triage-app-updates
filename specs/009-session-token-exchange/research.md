# Research: Session Token Exchange (Token-Expiry Mid-Flow Fix)

**Feature**: 009-session-token-exchange
**Date**: 2026-07-15
**Status**: Complete — all NEEDS CLARIFICATION resolved (2 items resolved in spec.md Clarifications session; remaining decisions below are implementation-pattern research, not spec ambiguities)

---

## Decision 1: Where the Exchange Runs — Root `+page.server.ts`

**Decision**: Perform the one-time session exchange inside the existing root `packages/frontend/src/routes/+page.server.ts` load function, for **every** recognised process type (not just `kiosk-verification`).

**Rationale**: `008-kiosk-shopper-flow` research (Decision 12) already established that root (`/`) is the shopper's single entry point for both `kiosk-verification` and `form-scan` — both `POST /api/qr/generate` and `GET /api/kiosk/token` mint root-relative URLs (`?t=<jwt>`) specifically so every shopper passes through root first. Root's load function already decodes the token, validates `process`, and returns `{ token, process }`, which the language-selection page (`+page.svelte`) uses to build the next navigation (`/{lang}/{process}?t=${data.token}`). Exchanging the token here — before that value is returned — means the *extended* token (not the original short-lived one) is what flows into every subsequent navigation and into `+layout.server.ts`'s per-request validation. This satisfies FR-001, FR-003, FR-004, and FR-010 with no new routing.

**Alternatives considered**:
- Exchanging inside `+layout.server.ts` (runs on every navigation) — rejected: FR-010 requires exchange to happen only once per session, not on every page; re-exchanging on every navigation would also re-trigger the API call repeatedly, working against FR-008 (abuse protection) and adding latency to every navigation instead of only the first.
- Exchanging inside `/[lang]/[process]/+page.server.ts` — rejected: this runs *after* language selection, but the bug also affects the pause *before* language selection (Acceptance Scenario 1), so the exchange must happen earlier, at root.

---

## Decision 2: Extend-Only Expiry Computation

**Decision**: `newExp = Math.max(originalPayload.exp, nowSeconds + SESSION_EXTEND_SECONDS)`.

**Rationale**: This single expression satisfies both required behaviours with no branching: a short-lived kiosk token (`exp` a few seconds out) is raised to `now + SESSION_EXTEND_SECONDS`; a form-scan token whose `exp` is already further in the future than `now + SESSION_EXTEND_SECONDS` is left unchanged because `Math.max` picks the larger value. The result is provably never smaller than the original (FR-002), and the SC-002/SC-005 "no regression for form-scan" outcomes fall out automatically rather than needing a special case.

**Alternatives considered**:
- `if (isKiosk) newExp = now + duration; else newExp = originalExp;` — rejected: hard-codes process-type branching, which directly conflicts with FR-003 ("uniformly to all... process types") and the edge case "must not be hard-coded to a single process type."

---

## Decision 3: Reuse Existing JWT Sign/Verify Primitives

**Decision**: The exchange service calls the existing `verifyToken` / `signToken` functions in `packages/api/src/services/jwt.service.ts` — no new signing/verification code path.

**Rationale**: `verifyToken` (a thin wrapper over `jsonwebtoken`'s `jwt.verify`) already performs full signature verification and expiry checking, and already throws the library's distinguishable error types (`TokenExpiredError` vs `JsonWebTokenError`), proven by the existing test `jwt.service.test.ts` (`toThrow('jwt expired')` for expired, generic throw for tampered). Reusing it means the exchange endpoint gets FR-011 (no weakening of tamper/expiry protection) for free, and avoids Principle III (Simplicity) violations from re-implementing verification.

**Classification logic** (used for both FR-006 log sites — the exchange endpoint and `+layout.server.ts`):
```typescript
import jwt from 'jsonwebtoken';
try {
  const payload = jwt.verify(token, secret);
  // ... valid, not expired
} catch (err) {
  if (err instanceof jwt.TokenExpiredError) {
    // outcome: expired
  } else {
    // outcome: invalid (malformed, bad signature, tampered)
  }
}
```

**Alternatives considered**: Manually inspecting `exp` before calling `verifyToken` — rejected: duplicates logic already inside `jwt.verify` and risks a TOCTOU-style mismatch between the manual check and the library's own clock/`clockTolerance` handling.

---

## Decision 4: Exchange Endpoint Response Shape — Distinguishable Rejection Reasons

**Decision**: `POST /api/session/exchange` returns:
- `200 { token }` — verification succeeded (regardless of whether `exp` needed raising); `token` is the reissued JWT.
- `401 { error: 'expired' }` — the presented token's signature is valid but it has passed its `exp`.
- `401 { error: 'invalid' }` — any other verification failure (malformed, bad signature, tampered, missing).
- `400 { error }` — request body fails schema validation (e.g. `token` missing).
- `429` — rate limit exceeded (standard `@fastify/rate-limit` response, matching `qr/generate.ts` and `kiosk/token.ts`).

**Rationale**: Returning the specific rejection reason lets the frontend's fail-open wrapper log a precise reason (`expired` / `invalid` / `timeout` / network `error`) without re-implementing JWT verification client-side — the API is the sole source of truth for token validity. This directly satisfies FR-006 at the exchange-step log site and gives the frontend everything needed to satisfy the "Session Extension Outcome" entity's distinguishable-reason requirement.

**Alternatives considered**: A single generic `401` with no reason — rejected: would force the frontend to blindly log "extension failed" without being able to distinguish expired vs. invalid, undermining FR-006/User Story 3.

---

## Decision 5: Fail-Open Timeout Pattern — Reuse `Promise.race` + Reject-Based Timeout

**Decision**: Reuse the exact pattern already implemented for proof-of-presence recording in root `+page.server.ts` (`008-kiosk-shopper-flow` Decision 9): a reject-based timeout promise raced against the `fetch` call, with the timeout set to 500ms per this feature's clarification.

**Rationale**: A resolve-based timeout would let `Promise.race` resolve silently without the `catch` block running, meaning the fail-open path would be taken but never logged. The existing reject-based helper (`timeout(ms)`) already solves this and is proven in production code and tests. Reusing it avoids introducing a second timeout implementation for a near-identical need (Principle III).

**Implementation** (new file, not inline, per Decision 8):
```typescript
function timeout(ms: number): Promise<never> {
  return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}
// ...
const result = await Promise.race([exchangeCall(token), timeout(500)]);
```

---

## Decision 6: Environment Variable — `SESSION_EXTEND_SECONDS`

**Decision**: New API-only env var `SESSION_EXTEND_SECONDS`, default `7200` (2 hours), read in `packages/api/src/services/session.service.ts` via `Number(process.env.SESSION_EXTEND_SECONDS ?? 7200)`. No corresponding frontend env var is needed — the frontend never computes expiry; it only calls the exchange endpoint and uses whatever `token` comes back.

**Rationale**: Matches the resolved clarification (FR-009) and the existing project convention of exposing tunable numeric behaviour via env vars with an in-code default (see `KIOSK_ROTATION_SECONDS` in `packages/api/src/routes/kiosk/token.ts`, defaulting to `20`).

**Alternatives considered**: Hard-coding `7200` — rejected: FR-009 explicitly requires configurability without a code change.

---

## Decision 7: Authentication and Rate Limiting for the Exchange Endpoint

**Decision**: Reuse `requireApiKey` (`packages/api/src/middleware/auth.ts`, backed by `INTERNAL_API_KEY`) as the route's `preHandler`, and apply a per-route `@fastify/rate-limit` config: `{ max: 300, timeWindow: '1 minute' }`.

**Rationale**: `requireApiKey` is the established, already-tested pattern for first-party-only internal endpoints (`qr/generate`, `presence/record`), satisfying FR-007 with zero new code. For the rate limit, this endpoint is called once per shopper session (unlike `qr/generate`, which is called once per *printed code*), so it needs a higher ceiling than `qr/generate`'s `100/min`. `300/min` is a reasonable starting point sized for a busy multi-kiosk airport deployment; per Principle III this is a tunable default, not a value derived from a specified SLA (the spec only requires *some* abuse protection, FR-008, not a specific number).

**Alternatives considered**: No rate limit — rejected: violates FR-008 explicitly. Matching `qr/generate`'s `100/min` — rejected: that endpoint is called by trusted internal systems minting codes in bulk-but-infrequent bursts, whereas this endpoint is called once per live shopper session and would be throttled during ordinary peak traffic.

---

## Decision 8: Frontend Exchange Logic Extracted to a Dedicated Helper Module

**Decision**: New file `packages/frontend/src/lib/server/session-exchange.ts` exports `exchangeSession(token: string): Promise<string>` — encapsulating the fetch call, the 500ms race, and all fail-open logging. It **never throws**; it always resolves to the token that should be used going forward (extended or original). `+page.server.ts` calls this one function and stays a thin orchestrator. The function takes only the raw `token` (no decoded-payload parameter) — the API is the sole source of truth for the token's claims, and no payload fields are needed for the exchange request body or its logging (per Decision 9's log shape, which is `component`/`outcome`/`reason` only).

**Rationale**: The existing proof-of-presence call is left inline in `+page.server.ts` (it was already shipped that way in 008), but this feature adds materially more branching (four distinct outcomes: extended / skipped-expired / skipped-invalid / skipped-timeout-or-error) which would push `+page.server.ts` toward the constitution's 150-line file limit and mix two unrelated concerns (proof-of-presence vs. session exchange) in one file, contrary to Principle I (Single Responsibility).

**Alternatives considered**: Inlining in `+page.server.ts` like proof-of-presence — rejected: acceptable for 008's simpler 3-outcome case, but this feature's added branching and its own logging responsibility justifies a dedicated module here.

---

## Decision 9: Final-Validation Logging in `+layout.server.ts`

**Decision**: Modify the existing `try { jwt.verify(token, secret); } catch { throw redirect(302, '/error'); }` block to classify the caught error (per Decision 3) and emit a structured log before redirecting, matching the existing `component`/`outcome` shape used by proof-of-presence.

**Rationale**: This is the "final validation step" referenced by FR-006 and User Story 3 — every shopper who ends up redirected to `/error` from a token check passes through this exact catch block, so it is the single correct place to guarantee the SC-004 100%-log-coverage requirement.

**Log shape**:
```json
{ "level": "warn",  "component": "session-validation", "outcome": "rejected", "reason": "expired" }
{ "level": "error", "component": "session-validation", "outcome": "rejected", "reason": "invalid" }
```

---

## Decision 10: SvelteKit Environment Variable Access — `$env/dynamic/private`

**Decision**: `session-exchange.ts` reads `API_BASE_URL` and `INTERNAL_API_KEY` via `$env/dynamic/private`, matching the existing proof-of-presence call in `+page.server.ts`.

**Rationale**: Consistent with `008-kiosk-shopper-flow` Decision 3 — dynamic private env vars are read at runtime, which is required by this project's existing test convention of setting env vars per test.
