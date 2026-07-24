# Quickstart: Kiosk Shopper Flow (008)

**Feature**: 008-kiosk-shopper-flow  
**Prerequisites**: Iterations 1–4b fully implemented and passing.

---

## Environment Setup

### API (`packages/api/.env`)

Ensure `INTERNAL_API_KEY` is set (already required from Iteration 1):

```env
INTERNAL_API_KEY=<strong-random-key-min-32-chars>
```

### Frontend (`packages/frontend/.env`)

Add the following server-only variables (used in `+page.server.ts`):

```env
# Server-only — accessed via $env/dynamic/private
INTERNAL_API_KEY=<same-value-as-api>
API_BASE_URL=http://localhost:3000
```

Ensure this public variable is set (triggers startup error if missing):

```env
# Public — accessed via $env/dynamic/public
PUBLIC_PORTAL_URL=https://portal.planet.com
```

---

## Database Migration

Run the new migration to create the `proof_of_presence` table:

```bash
# From repo root
psql $DATABASE_URL -f packages/api/src/db/migrations/002_create_proof_of_presence.sql
```

Verify the table was created:

```sql
\d proof_of_presence
```

Expected columns: `id`, `airport`, `kiosk_id`, `location`, `qr_instance_id`, `timestamp`, `created_at`.

---

## Running the Feature Locally

1. **Start API and frontend**:

```bash
pnpm dev:up
```

2. **Generate a kiosk-verification JWT** (use the live kiosk token endpoint — no auth required, matches what the physical kiosk display calls):

```bash
# Example using the API directly
curl "http://localhost:3000/api/kiosk/token?airport=LHR&location=Terminal%205&kiosk_id=K-007"
# → { "url": "https://shopper.planet.com?t=<jwt>", "expiresIn": 20 }
```

The returned `url` points at the root route (`?t=<jwt>`), not directly at `/en/kiosk-verification` — this is required so the shopper passes through root's proof-of-presence recording and language selection first.

3. **Simulate a kiosk scan** — open in a mobile browser (or desktop with responsive mode):

```
http://localhost:5173/?t=<jwt-from-step-2>
```

4. **Expect the flow**:
   - Root page (`/`) load records proof of presence, then renders the language selection grid directly (there is no separate `/select-language` route)
   - Select a language → navigate to `/{lang}/kiosk-verification?t=<jwt>`
   - KioskNextSteps page displayed with portal button

5. **Verify proof of presence was recorded**:

```sql
SELECT * FROM proof_of_presence ORDER BY created_at DESC LIMIT 5;
```

---

## Verifying Observability

Proof of presence outcomes are logged as structured JSON by the SvelteKit server. In development, check the terminal running `pnpm dev:up` for entries like:

```json
{ "component": "proof-of-presence", "outcome": "recorded", "airport": "LHR", "kiosk_id": "K-007" }
```

To simulate a timeout, temporarily slow the presence endpoint (e.g. add a `setTimeout` in `record.ts` > 500ms) and verify `outcome: 'timed_out'` appears and the shopper flow is unaffected.

---

## Running Tests

```bash
# All tests
pnpm test

# Frontend unit tests only
pnpm --filter frontend test

# API tests only
pnpm --filter api test

# Watch mode (frontend)
pnpm --filter frontend test --watch
```

Key new test files:
- `packages/frontend/tests/unit/KioskNextSteps.test.ts`
- `packages/frontend/tests/unit/hooks.server.test.ts`
- `packages/api/tests/unit/presence.service.test.ts`
- `packages/api/tests/integration/presence-record.integration.test.ts`

---

## Common Issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| Server fails to start with `PUBLIC_PORTAL_URL env var must be set` | `PUBLIC_PORTAL_URL` missing from `packages/frontend/.env` | Add `PUBLIC_PORTAL_URL=https://portal.planet.com` |
| `POST /api/presence/record` returns 401 | `INTERNAL_API_KEY` mismatch between API and frontend env files | Ensure both files have identical values |
| Presence not recorded but shopper flow continues | Expected behaviour on timeout/error — check server logs for `outcome` field | Normal — check DB and logs |
| Migration fails with `relation already exists` | Migration run twice | Safe to ignore — table already created |
