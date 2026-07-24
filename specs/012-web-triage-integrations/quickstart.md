# Quickstart: Web Triage App — Phase 3 Infrastructure Integrations

Validation guide for the three independent slices (CMS content, geolocation, analytics). See `data-model.md` and `contracts/` for exact shapes; this doc only covers how to run/verify each slice.

## Prerequisites

- `pnpm install` at repo root (adds `@keystatic/core`, `@vercel/functions`, `posthog-js` to `packages/triage-web`)
- A Keystatic Cloud project connected to this repo (or a dedicated content repo, per `KEYSTATIC_GITHUB_REPO`) with the collections/singleton from `contracts/keystatic-schema.md` created
- A PostHog Cloud (EU region recommended, per research.md Decision 6) project, with **"Discard client IP address"** enabled in Project Settings → Data Management
- Local `.env` in `packages/triage-web` with: `KEYSTATIC_GITHUB_REPO`, `KEYSTATIC_GITHUB_TOKEN` (read-only PAT), `PUBLIC_POSTHOG_KEY`, `PUBLIC_POSTHOG_HOST`

## Slice 1 — CMS content (User Story 1, P1)

1. `pnpm --filter triage-web test` — unit tests for `contentCache.ts`, `departureLocations.server.ts`, `customsApprovalSteps.server.ts`, `routingOutcomeContent.server.ts` (including the mocked-outage fallback path) MUST pass.
2. `pnpm --filter triage-web dev`, open the Keystatic Cloud admin, add a new departure location (any `locationType`) for an existing EU-27 country bucket, publish.
3. In a new browser session, navigate to `/form-scan/{country}` → complete Country of Purchase → on Trip Details, select that country as departure → confirm the new location appears in the dropdown within 5 minutes of publish (SC-016), without redeploying.
4. Edit that location's Customs Approval sub-step text, publish, reload Trip Details → Instructions for a session using that location → confirm the updated per-location text renders in the carousel (not the Phase 2 placeholder) (SC-017).
5. Edit the `send-to-planet` routing-outcome body text, publish, reload the Instructions screen (new session, non-digital-customs country/departure mismatch) → confirm updated text renders (SC-017).
6. Temporarily revoke `KEYSTATIC_GITHUB_TOKEN` (simulating an outage) and reload both screens → confirm they still render usable content (cached or static fallback), never blank/broken (SC-018).

## Slice 2 — Geolocation cascade (User Story 2, P2)

1. `pnpm --filter triage-web test` — `cascade.test.ts` MUST cover all 4 steps plus the EU-27-rejection edge case.
2. Deploy to a Vercel preview (or use `vercel dev` locally with a spoofed `x-vercel-ip-country` header) and load Trip Details from a non-purchase-country IP → confirm departure country pre-fills to the detected country (SC-019).
   - Repeat across a fixed set of at least 10 spoofed `x-vercel-ip-country` values spanning different EU-27 countries; SC-019 passes if ≥90% (≥9/10) correctly pre-fill.
3. Block/deny the browser location permission prompt → confirm the screen still renders immediately with the Phase 2 fallback (country of purchase), no error shown, no delay (SC-020).
4. Manually select a departure country, navigate back and forward → confirm the manual choice persists and is never overwritten by a later-resolving async geolocation result (FR-052).

## Slice 3 — Analytics (User Story 3, P3)

1. `pnpm --filter triage-web test` — `track.test.ts` MUST confirm a thrown/blocked PostHog SDK never propagates an error.
2. Walk the full flow (welcome → country of purchase → trip details → instructions) in a browser with PostHog's dev tools/network tab open → confirm `welcome_viewed`, `language_selected` (if triggered), `country_of_purchase_selected`, `trip_details_submitted`, `instructions_viewed`, and `routing_outcome_reached` all fire with the properties in `contracts/analytics-events.md` (SC-021).
3. In the PostHog dashboard, confirm no persistent `distinct_id` is reused across two separate full page reloads of the same browser (Session Recording/Persons tab should show two anonymous persons, not one) (FR-058).
4. Enable an ad-blocker (e.g. uBlock Origin) and repeat the full flow → confirm zero visible errors/delays and that the flow still completes normally (SC-022).

## Accessibility regression check (all slices)

- Run the existing `vitest-axe` component suite for `TripDetailsScreen` and `InstructionsScreen` → zero violations (SC-023, unchanged from Phase 1/2 standard).
