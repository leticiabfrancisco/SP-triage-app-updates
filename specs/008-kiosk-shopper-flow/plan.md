# Implementation Plan: Kiosk Shopper Flow

**Branch**: `008-kiosk-shopper-flow` | **Date**: 2026-05-28 | **Spec**: [spec.md](spec.md)  
**Input**: Feature specification from `/specs/008-kiosk-shopper-flow/spec.md`

## Summary

When a shopper scans a kiosk QR code, the root SvelteKit server load silently records proof of presence via an internal Fastify API call (500ms `Promise.race` timeout, `INTERNAL_API_KEY` auth), then redirects to language selection. After language selection the `kiosk-verification` branch in the existing process shell renders `KioskNextSteps.svelte` — a generic Planet-branded confirmation page with a portal button carrying UTM attribution parameters. A new Fastify endpoint (`POST /api/presence/record`) writes anonymous records to a new `proof_of_presence` PostgreSQL table. All 3 new i18n strings are added for 10 languages.

## Technical Context

**Language/Version**: TypeScript 5.x / Node.js 20.x  
**Primary Dependencies**: SvelteKit 2.x, Svelte 4.x, Fastify 4.x, PostgreSQL (`pg` 8.x), Vitest 2.x, `@testing-library/svelte`  
**Storage**: PostgreSQL — new `proof_of_presence` table via migration `002_create_proof_of_presence.sql`  
**Testing**: Vitest 2.x + `@testing-library/svelte` + jsdom (frontend unit); Vitest 2.x (API unit + integration)  
**Target Platform**: Node.js 20 server + mobile browser (SvelteKit SSR + client hydration)  
**Project Type**: Web application — SvelteKit 2 frontend + Fastify 4 API in pnpm monorepo  
**Performance Goals**: Proof of presence recording ≤ 500ms added to root page load; next steps page renders within 2s of language selection  
**Constraints**: No personal data in proof of presence records; WCAG 2.1 AA; 150-line file limit (constitution); `INTERNAL_API_KEY` must never reach the browser  
**Scale/Scope**: Anonymous audit records per kiosk scan; no deduplication; 10 languages; 3 new i18n keys; 1-year data retention

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. SOLID Design** — `KioskNextSteps.svelte` (display only), `presence.service.ts` (DB write only), `record.ts` (HTTP adapter only), `recordProofOfPresence` in `+page.server.ts` (HTTP caller only). Each has one reason to change. `presence.service.ts` depends on the `pool` abstraction.
- [x] **II. Test-First** — All tests listed in the Test Plan section below before implementation tasks are generated. Failing-test entry state described per file.
- [x] **III. Simplicity** — Reuses `pool`, `requireApiKey` middleware, `decodeToken`, `placeholder()` i18n pattern, `env.PUBLIC_PORTAL_URL`. `Promise.race` + `URLSearchParams` are idiomatic. No new infrastructure.
- [x] **IV. File Size Discipline** — `KioskNextSteps.svelte` ~100 lines; `presence.service.ts` ~25 lines; `record.ts` ~45 lines; modified `+page.server.ts` ~45 lines; modified `messages.ts` ~90 lines; modified `+page.svelte` ~115 lines (monitored — within limit).
- [x] **V. Deliberate Design** — Architecture, data model, and interface contract documented in `research.md`, `data-model.md`, and `contracts/presence-record.json` before tasks are generated.

*No gate violations. No Complexity Tracking entries required.*

## Project Structure

### Documentation (this feature)

```text
specs/008-kiosk-shopper-flow/
├── plan.md                      # This file
├── research.md                  # Phase 0 output
├── data-model.md                # Phase 1 output
├── quickstart.md                # Phase 1 output
├── contracts/
│   └── presence-record.json     # Phase 1 output
└── tasks.md                     # /speckit.tasks output (not created here)
```

### Source Code (repository root)

```text
packages/
├── api/
│   └── src/
│       ├── db/
│       │   └── migrations/
│       │       └── 002_create_proof_of_presence.sql   ← NEW
│       ├── routes/
│       │   └── presence/
│       │       └── record.ts                          ← NEW
│       ├── services/
│       │   └── presence.service.ts                    ← NEW
│       └── server.ts                                  ← MODIFIED (register presenceRoute)
│
└── frontend/
    └── src/
        ├── hooks.server.ts                            ← NEW (PUBLIC_PORTAL_URL startup check)
        ├── lib/
        │   ├── components/
        │   │   └── KioskNextSteps.svelte              ← NEW
        │   └── i18n/
        │       └── messages.ts                        ← MODIFIED (+3 keys × 10 langs)
        └── routes/
            ├── +page.server.ts                        ← MODIFIED (proof of presence call)
            └── [lang]/[process]/
                └── +page.svelte                       ← MODIFIED (kiosk-verification branch)
```

**Structure Decision**: Option 2 (web application). All new files follow existing monorepo conventions: Fastify routes in `src/routes/{domain}/`, services in `src/services/`, migrations in `src/db/migrations/`, Svelte components in `src/lib/components/`.

## Test Plan

*(Listed before implementation tasks — Constitution Principle II)*

### Frontend Unit Tests

**`KioskNextSteps.test.ts`** — initially failing (file does not exist)
- Renders `"You're all set"` heading for `lang=en`
- Renders body text for `lang=en`
- Portal `href` contains `utm_source=kiosk`
- Portal `href` contains `utm_medium=qr`
- Portal `href` contains `utm_campaign=airport`
- Portal `href` contains `utm_content=LHR-K-007` for `airport=LHR`, `kiosk_id=K-007`
- Planet logo (`·P`) present in DOM
- Checkmark SVG present in DOM
- `<a>` has `aria-label` attribute
- Link has no `target="_blank"` (opens in same tab)

**`messages.test.ts`** (extended) — initially failing (keys absent)
- `t('en', 'kiosk.success.heading')` → `"You're all set"`
- `t('en', 'kiosk.success.body')` → full body string
- `t('en', 'kiosk.success.cta')` → `"Open Shopper Portal"`
- All 3 keys non-empty for all 10 language codes

**`+page.server.test.ts`** (extended) — initially failing (no presence logic)
- `kiosk-verification` token → `recordProofOfPresence` fetch called once
- `form-scan` token → `recordProofOfPresence` fetch NOT called
- DB write timeout (mocked >500ms) → error logged, shopper still redirected
- DB write error (mocked 500 response) → error logged, shopper still redirected

**`hooks.server.test.ts`** — initially failing (file does not exist)
- Server handle throws / returns error when `PUBLIC_PORTAL_URL` is undefined

### API Unit Tests

**`presence.service.test.ts`** — initially failing (file does not exist)
- `recordPresence()` calls `pool.query()` with INSERT SQL and correct params
- `recordPresence()` propagates error on pool failure

### API Integration Tests

**`presence-record.integration.test.ts`** — initially failing (endpoint not registered)
- Valid payload + correct API key → 201 `{ recorded: true }`
- No `x-api-key` header → 401
- Wrong API key value → 401
- Missing `airport` → 400
- Missing `kiosk_id` → 400
- Missing `location` → 400
- Missing `qr_instance_id` → 400
- Successful call inserts 1 row with correct field values
- Two calls with same `qr_instance_id` → 2 rows (no deduplication)
