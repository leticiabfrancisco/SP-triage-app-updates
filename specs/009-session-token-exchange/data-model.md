# Data Model: Session Token Exchange (Token-Expiry Mid-Flow Fix)

**Feature**: 009-session-token-exchange
**Date**: 2026-07-15

---

## Entity: Shopper Session Credential (existing JWT payload — no schema change)

The shopper's session credential is the same `QrPayload` union already defined in `packages/api/src/types/payload.ts`. This feature does not add, rename, or remove any claim — it only changes the *value* of `exp` produced by a new operation (the exchange), and only when that operation runs.

| Claim | Type | Notes |
|-------|------|-------|
| `process` | `'form-scan' \| 'kiosk-verification'` | Unchanged by exchange. |
| `ref` | `string` | Unchanged by exchange. |
| `exp` | `number` (Unix seconds) | The only claim the exchange may change. Extend-only (see below). |
| `iat` | `number?` | Re-stamped to the exchange time by `jwt.sign` (existing library behaviour); informational only, per `002-language-selection-shell/data-model.md`. |
| `airport`, `location`, `kiosk_id`, `qr_instance_id` | `string` (kiosk-verification only) | Unchanged by exchange. |

**Extend-only rule (FR-002)**:
```
newExp = max(originalExp, now + SESSION_EXTEND_SECONDS)
```
`SESSION_EXTEND_SECONDS` defaults to `7200`, configurable via env var (FR-009).

---

## Entity: Session Extension Outcome

Not persisted — represented only as a structured log entry and, at the API boundary, as an HTTP response. Exactly one outcome occurs per shopper session (FR-010: exchange runs once, at root load).

| Outcome | Where determined | HTTP status (API) | Frontend behaviour | Log `component` / `outcome` / `reason` |
|---|---|---|---|---|
| **Extended** | API: `jwt.verify` succeeds | `200 { token }` | Uses the returned (possibly-unchanged) token for the rest of the flow | `session-exchange` / `extended` / — |
| **Rejected — expired** | API: `jwt.verify` throws `TokenExpiredError` | `401 { error: 'expired' }` | Fails open: continues with original token | API: `session-exchange` / `rejected` / `expired`.  Frontend: `session-exchange` / `skipped` / `expired` |
| **Rejected — invalid** | API: `jwt.verify` throws any other error | `401 { error: 'invalid' }` | Fails open: continues with original token | API: `session-exchange` / `rejected` / `invalid`.  Frontend: `session-exchange` / `skipped` / `invalid` |
| **Extension unavailable — timeout** | Frontend: 500ms race elapses first | n/a (call still in flight or abandoned) | Fails open: continues with original token | Frontend: `session-exchange` / `skipped` / `timeout` |
| **Extension unavailable — error** | Frontend: `fetch` rejects, non-JSON response, or unexpected status | n/a | Fails open: continues with original token | Frontend: `session-exchange` / `skipped` / `error` |

**Fail-open guarantee**: In every non-`extended` row, the shopper's original token is used unchanged — the exchange step never blocks or delays the shopper's journey (FR-005), and never grants validity to a token that wasn't already validly signed (FR-011 / SC-005).

**Relationship to final validation (`+layout.server.ts`)**: The Session Extension Outcome is independent of, and always precedes, the per-navigation final validation performed by `+layout.server.ts` on whichever token (original or extended) ends up in the URL. A "Rejected — expired/invalid" or "Extension unavailable" outcome does not itself send the shopper to the error page; it only means the *original* token continues onward, which final validation may subsequently accept (still within its own window) or reject (already expired/invalid), per the existing edge case: "the shopper still reaches the existing error page — this is an accepted residual risk."

---

## API Contract Data: `POST /api/session/exchange`

### Request

| Field | Type | Required | Notes |
|---|---|---|---|
| `token` | `string` | Yes | The shopper's current (un-exchanged) session credential, exactly as received in the `t` URL param. |

Auth: `x-api-key` header, matched against `INTERNAL_API_KEY` (same convention as `/api/qr/generate` and `/api/presence/record`).

### Response

| Status | Body | Meaning |
|---|---|---|
| `200` | `{ "token": string }` | Reissued JWT with extend-only `exp`; all other claims preserved verbatim. |
| `400` | `{ "error": string }` | Request body failed schema validation (e.g. missing `token`). |
| `401` | `{ "error": "expired" }` | Presented token's signature is valid but past its `exp`. |
| `401` | `{ "error": "invalid" }` | Presented token is malformed, has an invalid signature, or is otherwise not a well-formed credential. |
| `401` | `{ "error": "Unauthorized" }` | Missing/incorrect `x-api-key` (existing `requireApiKey` shape, unchanged). |
| `429` | *(standard `@fastify/rate-limit` body)* | Exchange call volume exceeded `300` requests/minute (per API key). |

---

## No New Persisted Entities

This feature introduces no new database tables or columns. It is purely a token-reissuance and logging concern layered over the existing JWT sign/verify infrastructure (`001-tax-free-shopper-platform`).
