# Quickstart: Instructions Content Restructure

Validation guide for the three user stories. See `data-model.md` and `contracts/` for exact shapes/rules; this doc only covers how to run/verify each change.

## Prerequisites

- `pnpm install` at repo root (no new dependencies added by this feature).
- `packages/triage-web/.env` present (gitignored — copy `.env.example`; required for `$env/static/public` at dev-server boot, per repo memory).
- **Do not** use `pnpm run <script>` in this package (blocked by `[ERR_PNPM_IGNORED_BUILDS]`, per repo memory) — call binaries directly, e.g. `./node_modules/.bin/vitest run`, `./node_modules/.bin/vite dev`.

## User Story 1 — Simplified sequential instructions (no carousel) (P1)

1. `cd packages/triage-web && ./node_modules/.bin/vite dev` → open `/form-scan/es` → walk to Instructions for a location with 1 customs-approval sub-step (e.g. Madrid T4).
2. Confirm you see step "1" (customs-approval) and step "2" (routing outcome), both fully visible with **no** carousel controls (no prev/next buttons, no "1/2" indicator) anywhere on the screen.
3. Repeat for a location with 2 sub-steps (if none exists in Spain content yet, use a newly-authored two-baggage-flow country from User Story 3, e.g. Austria/Vienna) → confirm steps "1", "2", "3" all render simultaneously.
4. `./node_modules/.bin/vitest run tests/component/InstructionsScreen.test.ts` — passes, asserting numbering adapts to `customsApprovalSteps.length`.

## User Story 2 — Departure locations grouped by country (P2)

1. Inspect `packages/triage-web/content/departure-locations/` → confirm exactly one file per country (`es.yaml`, `at.yaml`, `de.yaml`, ...), not one file per location.
2. `./node_modules/.bin/vitest run tests/unit/departureLocations.server.test.ts` — passes, asserting a grouped-country fixture flattens into the same `DepartureLocation[]` shape consumers expect.
3. On `/form-scan/es/trip-details`, confirm the Spain location picker still lists all 12 original locations (Alicante, Barcelona T1/T2, Bilbao, Madrid T1/T2/T4, Malaga, Palma de Mallorca, Sevilla, Valencia, Other) — identical to before the restructuring (SC-005).
4. Pick Madrid Terminal 4 → continue to Instructions → confirm the same customs-approval content renders as before (the `customsApprovalSteps.locationCode` text-field lookup still resolves correctly against the now-grouped `departureLocations`).

## User Story 3 — Complete content for all remaining countries (P3)

1. Run the one-time content-generation script (see `contracts/content-generation-script.md`): `node scripts/generate-content/index.mjs` from `packages/triage-web/`.
2. Spot-check generated output: `packages/triage-web/content/departure-locations/at.yaml` contains Vienna; `packages/triage-web/content/customs-approval-steps/vienna-customs.yaml` contains 2 sub-steps (Austria has `has_two_baggage_flows: true`).
3. On `/form-scan/at/trip-details`, select Vienna → continue to Instructions → confirm 3 numbered steps render (2 customs-approval + 1 outcome), with the before/after-security copy visible without any carousel interaction.
4. Pick a country/location with no dedicated animation (e.g. most non-Spain airports) → confirm the customs-approval step falls back to its static image (or the generic placeholder if no image exists either) — no broken/blank step (FR-009).
5. `./node_modules/.bin/vitest run` — full suite passes, including updated `routingOutcomeContent.server.test.ts` (animationPath/imageSrc mapping) and any new content-driven fixtures.

## Full regression sweep

- `./node_modules/.bin/vitest run` — all unit + component tests pass, including `StepMedia.test.ts` (new), `InstructionsScreen.test.ts` (updated numbering), `departureLocations.server.test.ts`/`routingOutcomeContent.server.test.ts` (updated mappings). `CustomsApprovalCarousel.test.ts` no longer exists (component deleted).
- `./node_modules/.bin/playwright test` — updated `instructions.spec.ts` passes at both mobile/desktop projects, asserting no carousel controls exist and every step is visible without interaction.
- `./node_modules/.bin/vite build` (after `./node_modules/.bin/svelte-kit sync`) — zero new warnings.
