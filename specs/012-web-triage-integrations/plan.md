# Implementation Plan: Web Triage App — Phase 3 Infrastructure Integrations

**Branch**: `012-web-triage-integrations` | **Date**: 2026-07-17 | **Spec**: `specs/012-web-triage-integrations/spec.md`

**Input**: Feature specification from `/specs/012-web-triage-integrations/spec.md`

## Summary

Replaces the three Phase 2 placeholders in `packages/triage-web` with real infrastructure, delivered as three independent slices: (1) departure locations (airports, train stations, cruise ports, dropboxes, and other location types — matching the real-world content shape, not just airports) and Instructions-screen content move from hardcoded TypeScript constants to Keystatic CMS content (Keystatic Cloud, GitHub-backed), read server-side via `@keystatic/core`'s Reader API with a short-TTL cache and static-fallback for outages — content splits into per-location "Customs Approval" sub-steps (1–2, rendered as a horizontal carousel) and shared per-outcome "Final Action" content ("send form to Planet" plain instructions, or "keep the form" + external Shopper Portal link, per the existing routing decision); (2) the Trip Details departure-country default is upgraded from "always country of purchase" to a 4-step cascade (explicit session choice → Vercel server-side IP geolocation via `@vercel/functions` → browser Geolocation API + client-side reverse geocoding → country-of-purchase fallback), never blocking or erroring the screen; (3) PostHog product analytics is added client-side in anonymous/cookie-less mode (`persistence: 'memory'`, no `identify()`, IP discarding enabled at the project level) to capture funnel/drop-off events, wrapped in a fail-safe helper so collection failures never affect the shopper. No backend API (`packages/api`) changes; everything is additive within `packages/triage-web`. The Figma design's self-service "Upload stamped form" action and the real-world `country_specific_flow` per-location override are explicitly deferred to a future phase (see spec.md Clarifications, Session 2026-07-17).

## Technical Context

**Language/Version**: TypeScript 5.x, Svelte 4.x, SvelteKit 2.x (unchanged from Phase 1/2)

**Primary Dependencies**: Existing `@sveltejs/kit`, `svelte`, `accept-language-parser`, `lottie-web`, plus new: `@keystatic/core` (Reader API only — no Admin UI package needed, see research.md Decision 1), `@vercel/functions` (server-side geolocation/IP helpers), `posthog-js` (client analytics)

**Storage**: Keystatic content lives in this repo's Git history (Keystatic Cloud commits to GitHub on publish) and is read via the Reader API — no database. `sessionStorage`-backed `flowStore` (Phase 2) gains no new persisted fields; the detected departure country is recomputed per load, never persisted.

**Testing**: Vitest + `@testing-library/svelte` + `vitest-axe` (unchanged); new unit tests for the content cache/fallback logic, the geolocation cascade function, and the analytics fail-safe wrapper — all as pure/mockable modules per Constitution II

**Target Platform**: Mobile web (iOS Safari, Android Chrome), deployed to Vercel (`adapter-vercel`, `nodejs22.x` runtime)

**Project Type**: Web application (SvelteKit, client + minimal server-load code — no new backend service)

**Performance Goals**: Preserve existing <3s initial load on 4G; content-cache reads add no more than one cached in-memory lookup per screen load in the common case; geolocation cascade must not block Trip Details render (FR-051/SC-020 — server-side lookup is synchronous-from-headers with no external call latency; browser/reverse-geocode step is fire-and-forget with a short timeout and never blocks initial paint)

**Constraints**: Mobile-first, WCAG 2.1 AA, RTL for Arabic (FR-057, unchanged from Phase 1/2); content changes visible within 5 minutes (FR-047/SC-016); zero shopper-visible errors/delays from CMS, geolocation, or analytics failures (FR-048, FR-050, FR-055, SC-018, SC-020, SC-022); no persistent analytics visitor ID, no server-side IP retention (FR-058); 150-line file size cap (Constitution IV)

**Scale/Scope**: 3 independent integration slices layered on the existing 3 Phase 2 screens; 3 new Keystatic collections (departure locations — 5 location types; per-location customs approval steps, 1–2 sub-steps each; shared routing-outcome content, 2 entries) replacing 1 hardcoded list + 1 generic/path-specific instructions block; 1 geolocation cascade module; ~6 analytics event types

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. SOLID Design | ✅ PASS | Content fetching (`content/*.server.ts`), geolocation cascade (`geolocation/*`), and analytics (`analytics/*`) are isolated single-purpose modules consumed by existing screen components — no screen component talks to Keystatic/Vercel/PostHog SDKs directly |
| II. Test-First Development | ✅ PASS | Content cache/fallback logic, cascade resolution logic, and the analytics fail-safe wrapper are pure functions with injectable dependencies (reader, geolocation source, PostHog client), each unit-testable before wiring into components |
| III. Simplicity Over Complexity | ✅ PASS | Keystatic Cloud used purely via the framework-agnostic Reader API (no custom CMS backend); geolocation reuses Vercel's built-in request-header mechanism instead of a custom IP database; analytics uses the standard `posthog-js` client instead of a custom event pipeline |
| IV. File Size Discipline | ✅ PASS | Reader/cache/mapping split into separate small files per concern (see Project Structure); cascade split into pure resolver + two thin I/O adapters (server header read, browser call) |
| V. Deliberate Design | ✅ PASS | research.md resolves the three technical unknowns (Keystatic+SvelteKit fit, device-location→country mapping, anonymous PostHog config) before any code is written |
| UI Rules (Figma MCP) | ✅ PASS (N/A for new UI) | No new screens or visual components are introduced — Trip Details and Instructions screens keep their Phase 2 Figma-derived markup; only their data sources change from hardcoded constants to CMS/geolocation/analytics calls |

## Project Structure

### Documentation (this feature)

```text
specs/012-web-triage-integrations/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   ├── keystatic-schema.md
│   ├── geolocation-cascade.md
│   └── analytics-events.md
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
packages/triage-web/
├── keystatic.config.ts               # new: collections/singletons (research.md Decision 1)
├── package.json                      # + @keystatic/core, @vercel/functions, posthog-js
├── src/
│   ├── lib/
│   │   ├── content/
│   │   │   ├── keystaticReader.ts           # new: createReader/createGitHubReader setup
│   │   │   ├── contentCache.ts              # new: generic short-TTL in-memory cache helper
│   │   │   ├── departureLocations.server.ts # new: CMS read + cache + hardcoded fallback
│   │   │   ├── customsApprovalSteps.server.ts # new: per-location CMS read + cache + fallback
│   │   │   └── routingOutcomeContent.server.ts # new: per-outcome CMS read + cache + fallback
│   │   ├── geolocation/
│   │   │   ├── cascade.ts                   # new: pure resolveDepartureCountry() (research.md Decision 2)
│   │   │   ├── serverGeolocation.server.ts  # new: @vercel/functions geolocation() wrapper
│   │   │   └── browserGeolocation.ts        # new: navigator.geolocation + reverse-geocode call
│   │   ├── analytics/
│   │   │   ├── posthogClient.ts             # new: browser-guarded posthog-js init (anonymous config)
│   │   │   ├── track.ts                     # new: fail-safe capture() wrapper (try/catch, no-op on failure)
│   │   │   └── events.ts                    # new: named event constants + payload builders (FR-053/054/056)
│   │   ├── trip/
│   │   │   ├── locations.ts                 # existing — becomes the FR-048 static fallback dataset
│   │   │   ├── digitalCustoms.ts            # existing, unchanged
│   │   │   └── routing.ts                   # existing, unchanged
│   │   ├── stores/
│   │   │   └── flowStore.ts                 # existing — unchanged shape, still owns departureCountryManuallySet
│   │   └── components/
│   │       ├── TripDetailsScreen.svelte     # modified: consumes cascade result as initial default
│   │       └── InstructionsScreen.svelte    # modified: consumes CMS content instead of translation keys
│   └── routes/
│       └── form-scan/
│           └── [country_code]/
│               ├── trip-details/
│               │   ├── +page.server.ts      # new: server-side geolocation + CMS locations load
│               │   └── +page.svelte         # existing, passes through new load data
│               └── instructions/
│                   ├── +page.server.ts      # new: CMS instructions content load
│                   └── +page.svelte         # existing, passes through new load data
└── tests/
    ├── unit/
    │   ├── contentCache.test.ts             # new
    │   ├── departureLocations.server.test.ts# new (mocked reader; outage fallback path)
│   │   ├── customsApprovalSteps.server.test.ts # new (mocked reader; outage fallback path)
│   │   ├── routingOutcomeContent.server.test.ts # new (mocked reader; outage fallback path)
    │   ├── cascade.test.ts                  # new (pure resolver, all 4 cascade steps + EU-27 rejection)
    │   └── track.test.ts                    # new (PostHog init/capture throwing never propagates)
    └── component/
        ├── TripDetailsScreen.test.ts        # modified: covers cascade-provided default + manual override
        └── InstructionsScreen.test.ts       # modified: covers CMS content + fallback rendering
```

**Structure Decision**: Continues to build inside the existing `packages/triage-web` SvelteKit package — no new package, no changes to `packages/api`. Content, geolocation, and analytics are each added as a new sibling `lib/` folder with a small number of single-purpose files, wired into the *existing* Trip Details and Instructions routes via new `+page.server.ts` load functions (content + server-side geolocation) and a browser-only client module (device geolocation, analytics) — the screen components themselves keep their Phase 2 markup and only change what data they consume.

## Constitution Re-Check (Post Phase 1 Design)

| Principle | Status | Notes |
|-----------|--------|-------|
| I. SOLID Design | ✅ PASS | `content/`, `geolocation/`, and `analytics/` modules each own exactly one external integration; `TripDetailsScreen`/`InstructionsScreen` depend only on the mapped runtime shapes from data-model.md, never on `@keystatic/core`, `@vercel/functions`, or `posthog-js` directly |
| II. Test-First Development | ✅ PASS | `contracts/*.md` define pure-function/adapter signatures (`resolveDepartureCountry`, `track`, cache get-or-fetch) precisely so their unit tests can be written first, with the reader/geolocation/PostHog dependencies mocked |
| III. Simplicity Over Complexity | ✅ PASS | Reader API only (no embedded Admin UI, research.md Decision 1); header-read geolocation instead of Edge Middleware (Decision 4); standard `posthog-js` anonymous config instead of a custom pipeline (Decision 6) |
| IV. File Size Discipline | ✅ PASS | Every new file in Project Structure has one job (cache, reader setup, one cascade step, one adapter, one event catalogue) — none combine reading + caching + mapping + fallback in a single file |
| V. Deliberate Design | ✅ PASS | research.md's 6 decisions resolve every technical unknown flagged in Technical Context before data-model.md/contracts/quickstart were written |
| UI Rules (Figma MCP) | ✅ PASS (N/A) | No new/changed visual components; Figma frames referenced in `011-web-triage-core-screens/plan.md` remain the source of truth for `TripDetailsScreen`/`InstructionsScreen` markup, which is unchanged by this phase |

## Complexity Tracking

No constitution violations — no entries required.
