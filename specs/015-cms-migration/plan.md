# Implementation Plan: CMS Migration (Keystatic Replacement)

**Branch**: `015-cms-migration` | **Date**: 2026-07-23 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/015-cms-migration/spec.md`

## Summary

Replace Keystatic with a lightweight, git-based CMS admin (static client) that commits directly to the GitHub repository, preserving all three content collections as flat YAML files. The application's content loading layer will be refactored from the Keystatic Reader API to direct YAML parsing with Zod-validated type safety, eliminating the Keystatic dependency entirely.

## Technical Context

**Language/Version**: TypeScript 5.x (SvelteKit 2, Svelte 4)

**Primary Dependencies**: SvelteKit 2, Vite 5, `@sveltejs/adapter-vercel`, current CMS: `@keystatic/core ^0.5.0`

**Storage**: Flat YAML files in `packages/triage-web/content/` committed to GitHub

**Testing**: Vitest (unit), Playwright (E2E), `@testing-library/svelte`

**Target Platform**: Vercel (Node.js 22.x serverless), browser-based CMS admin

**Project Type**: Web application (SvelteKit) with embedded CMS admin

**Performance Goals**: Content loading adds <50ms to SSR; CMS admin loads in <3s

**Constraints**: No additional hosting infrastructure; no external database; monorepo structure (content under `packages/triage-web/`); <200 entries total

**Scale/Scope**: ~87 customs guide entries + 12 departure location entries + 2 routing outcome entries = ~101 total entries × 7 locales

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. SOLID Design | ✅ Pass | Content reader abstraction isolates CMS from app; each collection has its own module |
| II. Test-First Development | ✅ Pass | Migration can be verified with comparison tests; new content loader is testable in isolation |
| III. Simplicity Over Complexity | ✅ Pass | Replacing a complex dependency (Keystatic + cloud reader + GitHub reader) with direct YAML parsing is simpler |
| IV. File Size Discipline | ✅ Pass | Existing content modules are already small (<80 lines each); no violation anticipated |
| V. Deliberate Design | ✅ Pass | This plan documents all decisions before implementation |

**Gate result**: PASS — no violations.

## Project Structure

### Documentation (this feature)

```text
specs/015-cms-migration/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit.tasks command)
```

### Source Code (repository root)

```text
packages/triage-web/
├── content/                          # Flat YAML content (unchanged location)
│   ├── customs-approval-steps/
│   ├── departure-locations/
│   └── routing-outcome-content/
├── src/
│   ├── lib/
│   │   └── content/
│   │       ├── schemas/              # Zod schemas for each collection (new)
│   │       ├── yamlReader.ts         # Direct YAML content reader (replaces keystaticReader.ts)
│   │       ├── customsApprovalSteps.server.ts  # Refactored to use yamlReader
│   │       ├── departureLocations.server.ts    # Refactored to use yamlReader
│   │       └── routingOutcomeContent.server.ts # Refactored to use yamlReader
│   └── routes/
│       └── admin/                    # CMS admin route (new, static client)
├── static/
│   └── admin/                        # CMS admin static assets (if needed)
├── tests/
│   ├── unit/content/                 # Schema validation + reader tests
│   └── e2e/                          # Content rendering verification
└── keystatic.config.ts               # REMOVED at end of migration
```

## Complexity Tracking

No constitution violations to justify.
