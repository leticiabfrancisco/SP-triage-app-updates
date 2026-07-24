# Implementation Plan: Instructions Content Restructure

**Branch**: `014-instructions-content-restructure` | **Date**: 2026-07-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/014-instructions-content-restructure/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

Restructure the Instructions screen and its Keystatic content: (1) delete the `CustomsApprovalCarousel` and render every customs-approval sub-step plus the final routing-outcome step as one continuously numbered `NumberedStep` list — no carousel/prev-next controls; (2) group `departureLocations` content by country (one YAML file per country holding an array of locations) instead of one file per location, while keeping each location individually resolvable (`customsApprovalSteps.locationCode` becomes a plain text code instead of a Keystatic `relationship`, since relationships can't target items inside an array); (3) add optional `animationPath`/`image` to `routingOutcomeContent` so the final step follows the same animation → image → placeholder fallback already used for customs-approval sub-steps; (4) author complete `departureLocations` + `customsApprovalSteps` content for the 11 remaining countries found in `specs/content` (75 new locations), sourced from `specs/content/i18n/locales/*/concierge.json` + `specs/content/images|airport-images` + `specs/content/animations`, via a one-time Node content-generation script (no new runtime dependency).

## Technical Context

**Language/Version**: TypeScript 5 (Svelte 4 components), plain Node.js ESM for the one-time content-generation script (no TS build step needed for a script that isn't shipped/imported by the app)

**Primary Dependencies**: SvelteKit 2, `@keystatic/core` (Reader API only, no Admin UI), `sanitize-html` (unchanged), `lottie-web` / `@lottiefiles/dotlottie-web` (unchanged)

**Storage**: Keystatic Cloud-backed YAML content files under `packages/triage-web/content/**` (local `createReader` in dev); no database

**Testing**: Vitest (`./node_modules/.bin/vitest run`, unit + component), Playwright (`./node_modules/.bin/playwright test`, e2e/visual) — both pre-existing in `packages/triage-web`

**Target Platform**: Vercel serverless (nodejs22.x) + static browser client, mobile-first responsive web

**Project Type**: Web application — single existing package (`packages/triage-web`), no backend/API changes

**Performance Goals**: No new performance requirement; content fetch stays under the existing 5-minute cache TTL bound (FR-047, unchanged)

**Constraints**: Zero regression for existing Spain content/behavior (SC-005); 150-line file-size cap (constitution) applies to every new/edited source file, including the content-generation script (split into small modules)

**Scale/Scope**: 3 Keystatic schema changes, ~4 component changes (delete 1, add 1, edit 1, extend `NumberedStep` usage), 11 new per-country `departureLocations` YAML files (+ migrate Spain's 12 files into 1), 75 new `customsApprovalSteps` YAML files, 2 edited `routingOutcomeContent` YAML files, one-time content-generation script

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **SOLID / Single Responsibility**: PASS. The animation → image → reference-image → placeholder fallback cascade currently duplicated inline inside `CustomsApprovalCarousel.svelte` is extracted into a new single-purpose `StepMedia.svelte`, reused by both the customs-approval sub-steps and the new routing-outcome media slot — removes duplication instead of adding it.
- **Test-First Development**: PASS (planned). Every behavior change (numbered-step rendering, `departureLocations.server.ts` flattening, `routingOutcomeContent.server.ts` animation/image mapping, `StepMedia.svelte` cascade) gets a failing test written first, per `tasks.md` (Phase 2). Content-only YAML authoring has no test of its own (data, not logic) but is covered indirectly by the existing `departureLocations.server.test.ts`/`customsApprovalSteps.server.test.ts` fixtures plus a Playwright smoke check per new-country location (quickstart.md).
- **Simplicity / YAGNI**: PASS. `customsApprovalSteps.locationCode` becomes a plain `fields.text` (was `fields.relationship`) rather than inventing a new nested-relationship mechanism — smallest change that keeps the existing lookup-by-code logic in `customsApprovalSteps.server.ts` completely untouched. The existing `sanitizeHtml.ts` allow-list (`strong`/`b`/`em`/`i`/`br`) is deliberately **not** extended to support `<a>`/`<span>` tags found in some source copy (e.g. Austria's video link) — those are stripped-but-text-kept exactly as today's sanitizer already does for any unknown tag, avoiding a security-sensitive allow-list change for a non-required nice-to-have (documented in research.md).
- **File Size Discipline**: PASS (planned). New/edited files (`StepMedia.svelte`, updated `InstructionsScreen.svelte`, updated `.server.ts` files) are each comfortably under 150 lines given they're extracting/trimming, not adding, logic. The one-time content-generation script is split into small single-purpose modules (`scripts/generate-content/{readConcierge,mapAirport,writeContent,copyAssets,index}.mjs`), each under 150 lines, even though it is not part of the shipped app runtime.
- **Deliberate Design**: PASS. Data-model and Keystatic schema changes are documented in `data-model.md`/`contracts/keystatic-schema.md` before any implementation task is written.
- **UI Rules (Figma gate)**: N/A for schema/content work; the only visual change (removing carousel controls, one continuous numbered list) reuses the existing `NumberedStep.svelte` styling already established in `013-instructions-screen-fixes` — no new visual design, so no new Figma frame confirmation is required for this feature.

No violations — Complexity Tracking table is not needed.

## Project Structure

### Documentation (this feature)

```text
specs/014-instructions-content-restructure/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
packages/triage-web/
├── keystatic.config.ts                          # EDIT: grouped departureLocations schema,
│                                                 #   locationCode -> fields.text, routingOutcomeContent
│                                                 #   gains animationPath/image
├── content/
│   ├── departure-locations/                     # was 12 Spain files -> 1 `es.yaml` + 11 new country files
│   ├── customs-approval-steps/                  # 12 existing Spain files unchanged; +75 new location files
│   └── routing-outcome-content/
│       ├── digital-customs.yaml                 # EDIT: + animationPath, + image
│       └── send-to-planet.yaml                  # EDIT: + animationPath, + image
├── static/
│   ├── images/customs-approval/<locationCode>-customs/  # new per-location image/referenceImage assets
│   ├── images/routing-outcome/                  # new: digital-customs/send-to-planet illustration (if any)
│   └── lottie/                                  # new per-location .lottie files + 2 generic outcome animations
├── scripts/
│   └── generate-content/                        # NEW: one-time content-authoring tool (not imported by the app)
│       ├── index.mjs
│       ├── readConcierge.mjs
│       ├── mapAirport.mjs
│       ├── writeContent.mjs
│       └── copyAssets.mjs
├── src/lib/
│   ├── content/
│   │   ├── departureLocations.server.ts         # EDIT: flatten grouped per-country YAML into DepartureLocation[]
│   │   ├── customsApprovalSteps.server.ts       # unchanged (already reads locationCode as a plain string)
│   │   └── routingOutcomeContent.server.ts      # EDIT: map new animationPath/imageSrc fields
│   └── components/
│       ├── CustomsApprovalCarousel.svelte       # DELETE (replaced by direct NumberedStep rendering)
│       ├── StepMedia.svelte                     # NEW: extracted animation->image->referenceImage->placeholder cascade
│       ├── InstructionsScreen.svelte             # EDIT: render N substeps + 1 outcome step via NumberedStep + StepMedia
│       └── NumberedStep.svelte                   # unchanged
└── tests/
    ├── unit/
    │   ├── departureLocations.server.test.ts     # EDIT: grouped-fixture flattening assertions
    │   └── routingOutcomeContent.server.test.ts  # EDIT: animationPath/imageSrc mapping assertions
    ├── component/
    │   ├── CustomsApprovalCarousel.test.ts       # DELETE
    │   ├── StepMedia.test.ts                     # NEW
    │   └── InstructionsScreen.test.ts             # EDIT: numbering assertions (1 vs 2 substeps), no carousel controls
    └── e2e/
        └── instructions.spec.ts                  # EDIT: remove carousel assertions, assert full numbered list visible
```

**Structure Decision**: All work stays inside the existing `packages/triage-web` SvelteKit package — no new package, no `packages/api`/`packages/frontend` changes. This is a content-model + presentation refactor of the existing Phase 2/3 Instructions screen (`011-web-triage-core-screens`, `012-web-triage-integrations`, `013-instructions-screen-fixes`), plus a one-time, script-driven content-authoring pass that only touches `content/**`, `static/**`, and a new (non-runtime) `scripts/generate-content/` folder.

## Complexity Tracking

> No violations — this section is intentionally empty.
