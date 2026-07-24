# Quickstart: Kiosk Display Core

**Feature**: `006-kiosk-display-core`
**Branch**: `006-kiosk-display-core`
**Date**: 2026-05-25

---

## What This Feature Delivers

A browser-based kiosk display at `/kiosk` that:
- Validates `airport`, `location`, and `kiosk_id` URL parameters on server load (redirects to `/error` if any are missing or empty)
- Polls `GET /api/kiosk/token` to get a fresh signed JWT on every rotation cycle
- Renders the JWT as a QR code sized to `min(60vh, 60vw)`, with a 400 ms fade on each rotation
- Shows a numeric countdown timer
- Rotates a multilingual subtitle ("Scan to start your tax refund") through all 10 supported languages every 3 seconds with a 300 ms fade
- Suppresses the cookie consent banner and GDPR footer on the kiosk route
- Shows the Planet logo and a green connectivity dot

---

## New Environment Variable

Add to `packages/api/.env` (and any deployment config):

```env
KIOSK_ROTATION_SECONDS=20
```

Default is `20` if not set. All other required variables (`JWT_SECRET`, `SHOPPER_BASE_URL`) already exist.

---

## New npm Dependency

```bash
pnpm --filter frontend add qrcode
pnpm --filter frontend add -D @types/qrcode
```

---

## Files Created / Modified

### API

| File | Change |
|---|---|
| `packages/api/src/schemas/kiosk-token.schema.ts` | NEW — TypeBox query + response schemas |
| `packages/api/src/routes/kiosk/token.ts` | NEW — `GET /api/kiosk/token` route |
| `packages/api/src/server.ts` | MODIFY — register `kioskTokenRoute` |
| `packages/api/tests/integration/kiosk-token.test.ts` | NEW — integration tests (TDD: write first) |

### Frontend

| File | Change |
|---|---|
| `packages/frontend/src/lib/kiosk/kioskLanguages.ts` | NEW — 10-entry subtitle language array |
| `packages/frontend/src/lib/components/KioskDisplay.svelte` | NEW — orchestrator component |
| `packages/frontend/src/lib/components/KioskQrCode.svelte` | NEW — QR image + fade |
| `packages/frontend/src/lib/components/KioskSubtitle.svelte` | NEW — rotating subtitle |
| `packages/frontend/src/routes/kiosk/+page.server.ts` | NEW — param validation + redirect |
| `packages/frontend/src/routes/kiosk/+page.svelte` | NEW — kiosk route shell |
| `packages/frontend/src/routes/+layout.server.ts` | MODIFY — add `isKiosk` detection |
| `packages/frontend/src/routes/+layout.svelte` | MODIFY — conditional banner/footer |
| `packages/frontend/tests/unit/kioskLanguages.test.ts` | NEW — unit tests (TDD: write first) |
| `packages/frontend/tests/unit/KioskDisplay.test.ts` | NEW — unit tests (TDD: write first) |
| `packages/frontend/tests/unit/KioskSubtitle.test.ts` | NEW — unit tests (TDD: write first) |
| `packages/frontend/tests/unit/kioskPage.server.test.ts` | NEW — unit tests (TDD: write first) |

---

## Implementation Order

**Constitution II enforced: tests are written first (Red), then implementation (Green).**

### Phase A — API

1. `kiosk-token.schema.ts` — Define TypeBox query params schema (`airport`, `location`, `kiosk_id` as non-empty strings) and response schema (`url: string`, `expiresIn: number`).
2. `kiosk-token.test.ts` (**Red**) — Write failing tests:
   - `GET /api/kiosk/token?airport=LHR&location=T5&kiosk_id=K-007` → 200 with `url` containing `?t=` and `expiresIn: 20`
   - Missing `airport` → 400
   - Empty `kiosk_id=` → 400
   - Two rapid calls produce different `qr_instance_id` values in the decoded JWT
3. `routes/kiosk/token.ts` (**Green**) — Implement the route; use `crypto.randomUUID()` for `qr_instance_id`; use `kiosk_id` for `ref`; set `exp = now + (KIOSK_ROTATION_SECONDS ?? 20)`.
4. Register in `server.ts` — `await app.register(kioskTokenRoute, { prefix: '/api' })`.
5. Confirm all API tests pass: `pnpm -F api test`.

### Phase B — Frontend Data Layer

6. `kioskLanguages.ts` (**Start with test**) — Write `kioskLanguages.test.ts` first (array has 10 entries; Arabic entry has `dir: 'rtl'`; all entries have non-empty `text`). Then implement the array.

### Phase C — Layout Suppression

7. `+layout.server.ts` — Add `isKiosk: url.pathname.startsWith('/kiosk')` to the returned data.
8. `+layout.svelte` — Wrap `<CookieConsent />` and `<GdprFooter />` in `{#if !data.isKiosk}` blocks.
9. `kioskPage.server.test.ts` (**Red first**) — Test that loading `/kiosk` without params redirects to `/error`; loading with all params returns the config.
10. `+page.server.ts` — Implement param validation with `redirect(302, '/error')`.

### Phase D — UI Components

11. `KioskQrCode.svelte` — Accepts `src: string | null` prop; renders `<img>` with CSS fade class; no timers.
12. `KioskSubtitle.svelte` — Accepts no props; manages its own 3-second interval; renders current language entry with `dir` attribute; cleans up `onDestroy`.
13. `KioskSubtitle.test.ts` (**Red → Green**) — Render component; advance fake timers; assert subtitle text changes and Arabic is right-aligned.
14. `KioskDisplay.svelte` — Orchestrates: fetch token from `GET /api/kiosk/token?{config}` via `fetch`; generate QR via `qrcode.toDataURL(url, { margin: 2, color: { dark: '#000000', light: '#FFFFFF' } })`; manage countdown with `setInterval`; handle error state with retry.
15. `KioskDisplay.test.ts` (**Red → Green**) — Mock `fetch`; test error → "Starting up…"; success → QR rendered; countdown visible.
16. `+page.svelte` — Import `KioskDisplay`; pass `data.config` as props.

### Phase E — Verification

17. Run full test suite: `pnpm -F api test ; pnpm -F frontend test`
18. Start dev environment and manually load `/kiosk?airport=LHR&location=Terminal5&kiosk_id=K-007`.
19. Verify QR appears, countdown runs, QR rotates at the configured interval.
20. Verify subtitle cycles through all 10 languages.
21. Load `/kiosk` without params — confirm redirect to `/error`.
22. Load language selection page — confirm cookie banner and footer still appear.

---

## Verification Checklist

### API

- [ ] `GET /api/kiosk/token?airport=LHR&location=Terminal5&kiosk_id=K-007` → 200 with `url` and `expiresIn`
- [ ] `url` contains `/en/kiosk-verification?t=` prefix
- [ ] Decoded JWT contains `process: 'kiosk-verification'`, `airport`, `location`, `kiosk_id`, `qr_instance_id`
- [ ] Two rapid calls produce different `qr_instance_id` values
- [ ] Missing or empty parameter → 400

### Frontend

- [ ] `/kiosk` without params → redirect to `/error`
- [ ] `/kiosk?airport=LHR&location=Terminal5&kiosk_id=K-007` → kiosk display
- [ ] QR code appears within 2 seconds of page load
- [ ] Countdown timer decrements correctly
- [ ] QR fades out then in on each rotation
- [ ] "Starting up…" appears when API is unreachable
- [ ] Subtitle rotates every 3 seconds with fade transition
- [ ] Arabic subtitle is right-aligned
- [ ] Planet logo is visible
- [ ] Connectivity dot is visible
- [ ] Cookie consent banner NOT visible on kiosk route
- [ ] GDPR footer NOT visible on kiosk route
- [ ] Cookie consent banner VISIBLE on language selection page
- [ ] GDPR footer VISIBLE on language selection page

### Regression

- [ ] All pre-existing tests pass: `pnpm -F api test ; pnpm -F frontend test`
