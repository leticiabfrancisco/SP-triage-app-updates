# Quickstart: Session Token Exchange (009)

**Feature**: 009-session-token-exchange
**Prerequisites**: `001-tax-free-shopper-platform`, `002-language-selection-shell`, `003-form-scan`, `006-kiosk-display-core`, `008-kiosk-shopper-flow` fully implemented and passing.
**Branch**: work continues on `008-kiosk-shopper-flow` (no new branch — see spec.md header note).

---

## Environment Setup

### API (`packages/api/.env`)

Add the new tunable extension duration (defaults to `7200` if unset — no code change needed to accept the default):

```env
# Extended session validity in seconds, applied by POST /api/session/exchange (extend-only)
SESSION_EXTEND_SECONDS=7200
```

`INTERNAL_API_KEY` is already required (reused, no new key).

### Frontend (`packages/frontend/.env`)

No new variables — the exchange call reuses the existing `INTERNAL_API_KEY` and `API_BASE_URL` already configured for proof-of-presence recording.

---

## Running the Feature Locally

1. **Start API and frontend**:

```bash
pnpm dev:up
```

2. **Mint a short-lived kiosk token** (reproduces the bug scenario):

```bash
curl "http://localhost:3000/api/kiosk/token?airport=LHR&location=Terminal%205&kiosk_id=K-007"
# → { "url": "https://shopper.planet.com?t=<jwt>" } — this token expires in ~20s (KIOSK_ROTATION_SECONDS)
```

3. **Simulate the scan**:

```
http://localhost:5173/?t=<jwt-from-step-2>
```

4. **Reproduce and verify the fix** — on the language selection screen that loads, wait **longer than 20 seconds** (the original token's rotation window) before tapping a language. Confirm:
   - You are **not** redirected to `/error`.
   - Selecting a language and continuing through the process screen succeeds.
   - The terminal running `pnpm dev:up` shows a `session-exchange` log entry with `outcome: "extended"` from the initial root page load (this happened *before* the wait, while the original token was still valid).

5. **Verify form-scan is unaffected** — generate a form-scan link with a far-future expiry via `POST /api/qr/generate`, load it, and confirm the flow behaves identically to before this feature (no shortening, no new prompts or delays).

6. **Verify fail-open behaviour** — stop the API server (`pnpm --filter api dev` process) and load a fresh kiosk/form-scan link at the root route. Confirm:
   - The language selection screen still renders within the normal load time (no multi-second hang — bounded by the 500ms timeout).
   - The terminal shows a `session-exchange` log entry with `outcome: "skipped"` and a `reason` of `"timeout"` or `"error"`.

7. **Verify expired-vs-invalid log distinction**:
   - Load `/?t=<a token whose exp has already passed>` → expect a `session-validation` log entry with `reason: "expired"` before the `/error` redirect.
   - Load `/?t=<a syntactically broken or tampered token>` → expect a `session-validation` log entry with `reason: "invalid"` before the `/error` redirect.

---

## Calling the Exchange Endpoint Directly

```bash
curl -X POST http://localhost:3000/api/session/exchange \
  -H "x-api-key: $INTERNAL_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"token":"<jwt>"}'
```

Expected: `200 { "token": "<reissued jwt>" }` for a currently-valid token, decodable (e.g. via [jwt.io](https://jwt.io) or `decodeToken`) to confirm `exp` reflects `max(originalExp, now + SESSION_EXTEND_SECONDS)` and all other claims are unchanged. See [contracts/session-exchange.json](contracts/session-exchange.json) for the full response contract.

---

## Verifying Observability

Both new/changed log sites use structured JSON with a consistent `component` field, matching the existing `proof-of-presence` convention:

```json
{ "level": "info",  "component": "session-exchange",   "outcome": "extended" }
{ "level": "warn",  "component": "session-exchange",   "outcome": "skipped", "reason": "expired" }
{ "level": "warn",  "component": "session-exchange",   "outcome": "skipped", "reason": "timeout" }
{ "level": "error", "component": "session-exchange",   "outcome": "skipped", "reason": "invalid" }
{ "level": "warn",  "component": "session-validation", "outcome": "rejected", "reason": "expired" }
{ "level": "error", "component": "session-validation", "outcome": "rejected", "reason": "invalid" }
```

See [data-model.md](data-model.md) for the full outcome table.
