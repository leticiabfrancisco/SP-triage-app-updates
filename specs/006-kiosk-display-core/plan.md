# Implementation Plan: Kiosk Display Core

**Branch**: `006-kiosk-display-core` | **Date**: 2026-05-25 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/006-kiosk-display-core/spec.md`

## Summary

Deliver the core airport kiosk display: a new `GET /api/kiosk/token` API endpoint that mints a short-lived kiosk JWT and returns it as a shopper URL; a SvelteKit `/kiosk` route that validates URL parameters server-side and, on the client, polls the endpoint on a countdown cycle, generates a QR code using the `qrcode` package, and displays a rotating multilingual subtitle. The root layout is updated to suppress the cookie consent banner and GDPR footer on the kiosk route.

## Technical Context

**Language/Version**: TypeScript 5.x (API + Frontend)
**Primary Dependencies**: Fastify 4, SvelteKit 2, Svelte 4, jsonwebtoken 9, @sinclair/typebox 0.33, qrcode (new — to be added to frontend)
**Storage**: N/A (no new DB tables; tokens are stateless JWTs)
**Testing**: Vitest 2 (API integration + frontend unit)
**Target Platform**: API — Node.js on Linux; Frontend — Chrome latest 2 versions (desktop kiosk mode)
**Project Type**: Web service (API) + Web application (Frontend SvelteKit SSR+CSR)
**Performance Goals**: QR code displayed within 2 seconds of page load; countdown accurate to ±1 s
**Constraints**: No new top-level npm packages beyond `qrcode`; all files ≤150 lines; no auth on kiosk token endpoint; tokens short-lived (default 20 s)
**Scale/Scope**: One new API route, one new frontend route, ~8 new source files, ~5 test files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Verify the following before proceeding with implementation planning:

- [x] **I. SOLID Design** — Each planned component has a single, named responsibility. No planned
  class or module depends on a concrete rather than an abstraction.
  - `token.ts` route: handles only GET /api/kiosk/token. Depends on `jwt.service` abstraction.
  - `KioskDisplay.svelte`: orchestrates rotation state and token polling.
  - `KioskQrCode.svelte`: renders QR image + fade. No business logic.
  - `KioskSubtitle.svelte`: manages subtitle rotation. No knowledge of QR lifecycle.
  - `kioskLanguages.ts`: pure data — no behaviour.
  - Layout: `+layout.server.ts` detects kiosk route; `+layout.svelte` conditionally renders.

- [x] **II. Test-First** — Tests are planned and listed before implementation tasks. The plan
  explicitly identifies which tests will be written first and what their failing state looks like.
  - See Test Plan section. All test files are created before their corresponding source files.

- [x] **III. Simplicity** — The chosen approach is the simplest solution that satisfies the
  requirement. Any complexity present is justified against a concrete, current need.
  - `crypto.randomUUID()` for instance ID — no uuid package needed.
  - `qrcode.toDataURL()` as `<img src>` — no canvas management needed.
  - `isKiosk` detected via `url.pathname` in layout.server.ts — no store, no prop drilling.
  - No authentication on the endpoint — justified by short token lifetime (spec Q2).

- [x] **IV. File Size Discipline** — No planned source file is expected to exceed 150 lines. Files
  that risk exceeding 150 lines are pre-decomposed in the project structure.
  - `KioskDisplay.svelte` is the tightest at ~130 lines (script + template + style). Timer and
    fetch logic is extracted to `kioskRotation.ts` if it approaches 150.
  - All other planned files are well under 150 lines.

- [x] **V. Deliberate Design** — Architecture and data-model decisions are documented in this plan
  before any implementation tasks are written.
  - URL format, `ref` field convention, `isKiosk` detection pattern, and component decomposition
    are all decided and documented before tasks are generated.

## Project Structure

### Documentation (this feature)

```text
specs/006-kiosk-display-core/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── kiosk-token.json # API contract
└── tasks.md             # Phase 2 output (/speckit.tasks)
```

### Source Code

```text
packages/api/src/
├── routes/
│   ├── qr/generate.ts          (existing)
│   ├── scan/upload.ts          (existing)
│   ├── scan/failure.ts         (existing)
│   └── kiosk/
│       └── token.ts            (NEW) GET /api/kiosk/token
├── schemas/
│   ├── qr-generate.schema.ts   (existing)
│   └── kiosk-token.schema.ts   (NEW) TypeBox request/response schemas
├── services/
│   └── jwt.service.ts          (existing — reused, no changes)
├── types/
│   └── payload.ts              (existing — KioskPayload already defined)
└── server.ts                   (MODIFY) register kiosk route

packages/api/tests/integration/
├── qr-generate.test.ts         (existing)
├── scan-upload.test.ts         (existing)
├── scan-failure.test.ts        (existing)
└── kiosk-token.test.ts         (NEW)

packages/frontend/src/
├── lib/
│   ├── kiosk/
│   │   └── kioskLanguages.ts   (NEW) subtitle language/translation array
│   └── components/
│       ├── KioskDisplay.svelte (NEW) orchestrator: fetch, countdown, rotation
│       ├── KioskQrCode.svelte  (NEW) QR img + fade animation
│       └── KioskSubtitle.svelte(NEW) rotating multilingual subtitle
├── routes/
│   ├── +layout.server.ts       (MODIFY) add isKiosk detection
│   ├── +layout.svelte          (MODIFY) conditional CookieConsent/GdprFooter
│   └── kiosk/
│       ├── +page.server.ts     (NEW) validate URL params, redirect on invalid
│       └── +page.svelte        (NEW) kiosk shell, passes config to KioskDisplay
└── ...

packages/frontend/tests/unit/
├── kioskLanguages.test.ts      (NEW)
├── KioskDisplay.test.ts        (NEW)
├── KioskSubtitle.test.ts       (NEW)
└── kioskPage.server.test.ts    (NEW)
```

**Structure Decision**: Two-package monorepo (Option 2 variant). API package adds one new route directory. Frontend adds one new route, three new components, and one new library module. No new top-level packages.

## Test Plan

*Listed before implementation tasks per Constitution Principle II.*

| Test File | Tests First Written (Red) | Covers |
|---|---|---|
| `api/tests/integration/kiosk-token.test.ts` | Returns 200 with `url`+`expiresIn`; returns 400 on missing/empty params; `qr_instance_id` is unique per request | FR-003, FR-004, FR-005, FR-006 |
| `frontend/tests/unit/kioskPage.server.test.ts` | Redirects to /error on missing/empty params; returns config on valid params | FR-001, FR-002 |
| `frontend/tests/unit/kioskLanguages.test.ts` | Array has exactly 10 entries; Arabic entry has `dir: 'rtl'`; all entries have `text` property | FR-012, FR-013 |
| `frontend/tests/unit/KioskSubtitle.test.ts` | Renders initial subtitle; advances on tick; Arabic is right-aligned | FR-012, FR-013, FR-014 |
| `frontend/tests/unit/KioskDisplay.test.ts` | Shows "Starting up…" when fetch fails; renders QR img when fetch succeeds; countdown decrements | FR-007, FR-009, FR-010, FR-011 |

## Complexity Tracking

No constitution violations — no entries required.
