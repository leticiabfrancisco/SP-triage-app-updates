# Quickstart: Kiosk Sleep Mode & Resilience

**Feature**: `007-kiosk-sleep-resilience`
**Branch**: `007-kiosk-sleep-resilience`

---

## Prerequisites

- Spec 006 (`006-kiosk-display-core`) fully implemented and passing all tests
- Docker stack running: `pnpm dev:up` (starts API + DB)
- Frontend dev server: `pnpm --filter frontend dev --host`

---

## Environment Variables

Add to `packages/frontend/.env` (create if absent, copy from `.env.example` first):

```dotenv
# Kiosk sleep mode (seconds). 0 = sleep disabled.
PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=600

# FOR TESTING ONLY — set true to lock QR code and prevent rotation
PUBLIC_KIOSK_FIXED_QR=false

# Connectivity indicator display mode: permanent | touch
PUBLIC_KIOSK_INDICATOR_MODE=permanent
```

> **Production values**: `PUBLIC_KIOSK_FIXED_QR` MUST be `false` or absent. `PUBLIC_KIOSK_INDICATOR_MODE`
> defaults to `permanent` if not set.

---

## Running the Kiosk

Navigate to:
```
http://localhost:5173/kiosk?airport=LHR&location=Terminal5&kiosk_id=K-007
```

You should see the QR code display with a green connectivity dot in the header. The page rotates
the QR code every 20 seconds.

---

## Testing Sleep Mode

**Trigger early sleep**: Set a short timeout to avoid waiting 10 minutes.

```dotenv
PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=5
```

Restart the dev server (`pnpm --filter frontend dev --host`), load the kiosk URL, and stop
interacting. After 5 seconds the display should fade to the black sleep screen with the Planet logo
and a rotating "Touch to start" subtitle.

**Wake**: Click or tap anywhere on the sleep screen. The QR code should reappear within ~1 second.

**Disable sleep**: Set `PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=0`. The kiosk will never sleep
regardless of inactivity.

---

## Testing Offline Resilience

1. Load the kiosk and confirm a QR code is displayed (green dot).
2. Stop the API server: `docker compose stop api` (or kill the Fastify process).
3. Wait for the rotation timer to fire (up to 20 s). The QR code should remain displayed; the
   connectivity dot should turn amber. No error message should appear.
4. Restart the API: `docker compose start api`. On the next rotation the dot should return to green.

**First-load with no API**:

1. Stop the API before loading the kiosk page.
2. Navigate to the kiosk URL. "Starting up…" should be displayed.
3. Every 5 seconds a retry is attempted. Start the API — the QR should appear automatically.

---

## Testing Fixed QR Mode

```dotenv
PUBLIC_KIOSK_FIXED_QR=true
```

Reload the kiosk. The QR code should never change across rotation cycles. The countdown timer and
subtitle continue rotating normally. The connectivity dot still reflects real API reachability.

> **Developer tip**: Scan the fixed QR repeatedly without it expiring mid-test.

---

## Testing Connectivity Indicator: Touch Mode

```dotenv
PUBLIC_KIOSK_INDICATOR_MODE=touch
```

Reload the kiosk. The connectivity dot should be hidden. Tap the top-right corner of the screen —
the dot should appear for 3 seconds then hide again.

---

## Running Tests

```bash
# All frontend unit tests
pnpm --filter frontend test

# Watch mode (for TDD)
pnpm --filter frontend test:watch

# Specific test files
pnpm --filter frontend test kioskConfig
pnpm --filter frontend test KioskSleep
pnpm --filter frontend test kioskPage
```

---

## Key Files Changed by This Feature

| File | Change |
|------|--------|
| `packages/frontend/src/lib/kiosk/kioskConfig.ts` | **NEW** — all timing/feature-flag constants |
| `packages/frontend/src/lib/kiosk/kioskLanguages.ts` | **MODIFY** — add `touchToStart` to each entry |
| `packages/frontend/src/lib/components/KioskSleep.svelte` | **NEW** — sleep screen overlay |
| `packages/frontend/src/lib/components/ConnectivityIndicator.svelte` | **NEW** — indicator with mode support |
| `packages/frontend/src/lib/components/KioskDisplay.svelte` | **MODIFY** — new prop interface; fetch moves to shell |
| `packages/frontend/src/routes/kiosk/+page.svelte` | **MODIFY** — full replacement; state machine owner |
