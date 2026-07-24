# Implementation Plan: Web Triage App — Phase 1 Foundation

**Branch**: `010-web-triage-app` | **Date**: 2026-07-16 | **Spec**: `specs/010-web-triage-app/spec.md`

**Input**: Feature specification from `/specs/010-web-triage-app/spec.md`

## Summary

New `packages/triage-web` SvelteKit package deployed to Vercel that serves a shopper-facing tax-free refund triage flow. Phase 1 covers project scaffolding with Vercel deployment, i18n foundation with 7+ language support (browser auto-detection + manual override + localStorage persistence), and the welcome/start screen with Planet branding. Entry point is a static QR code at `/form-scan/[country_code]` with EU-27 validation.

## Technical Context

**Language/Version**: TypeScript 5.x, Svelte 4.x, SvelteKit 2.x

**Primary Dependencies**: `@sveltejs/kit`, `@sveltejs/adapter-vercel`, `svelte`, `accept-language-parser`

**Storage**: localStorage (language preference persistence), in-memory fallback when unavailable

**Testing**: Vitest + @testing-library/svelte + vitest-axe (WCAG 2.1 AA)

**Target Platform**: Mobile web (iOS Safari, Android Chrome), deployed to Vercel

**Project Type**: Web application (SvelteKit, client-only — no backend API for Phase 1)

**Performance Goals**: < 3s initial load on 4G mobile, all UI text from translation files

**Constraints**: Mobile-first (360px primary viewport), WCAG 2.1 AA, RTL support for Arabic, no Scanbot dependency

**Scale/Scope**: 7+ supported languages, EU-27 country validation, 2 screens (welcome + error)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. SOLID Design | ✅ PASS | i18n module separated from UI components; language detection, persistence, and rendering are distinct concerns |
| II. Test-First Development | ✅ PASS | All i18n logic, country validation, language detection testable with Vitest; welcome screen tested with @testing-library/svelte + vitest-axe |
| III. Simplicity Over Complexity | ✅ PASS | No backend API, no CMS, no analytics in Phase 1; static content only |
| IV. File Size Discipline | ✅ PASS | Translation files per-language keep files small; components decomposed by screen |
| V. Deliberate Design | ✅ PASS | Full plan/research/data-model before implementation |

## Project Structure

### Documentation (this feature)

```text
specs/010-web-triage-app/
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
├── package.json
├── svelte.config.js
├── vite.config.ts
├── tsconfig.json
├── vercel.json
├── src/
│   ├── app.html
│   ├── app.css
│   ├── lib/
│   │   ├── i18n/
│   │   │   ├── languages.ts          # Supported language definitions
│   │   │   ├── detection.ts          # Browser language detection logic
│   │   │   ├── store.ts              # Reactive language store + localStorage
│   │   │   └── translations/
│   │   │       ├── en.ts             # English (bundled inline, guaranteed fallback)
│   │   │       ├── fr.ts
│   │   │       ├── de.ts
│   │   │       ├── es.ts
│   │   │       ├── it.ts
│   │   │       ├── pt.ts
│   │   │       └── ar.ts
│   │   ├── countries/
│   │   │   └── eu27.ts              # EU-27 country code validation
│   │   └── components/
│   │       ├── Header.svelte         # Shopper Portal logo + nav controls
│   │       ├── LanguageSheet.svelte   # Bottom sheet language selector
│   │       └── WelcomeScreen.svelte   # Welcome/start screen content
│   └── routes/
│       └── form-scan/
│           ├── +page.svelte      # Catch-all: branded error for bare /form-scan/
│           ├── +page.ts          # Returns { valid: false } for missing country code
│           └── [country_code]/
│               ├── +page.svelte      # Welcome screen route
│               └── +page.ts          # Country code validation + load
├── static/
│   └── logo.svg                      # Planet/Shopper Portal logo
└── tests/
    ├── setup.ts
    ├── unit/
    │   ├── eu27.test.ts
    │   ├── detection.test.ts
    │   ├── store.test.ts
    │   └── languages.test.ts
    └── component/
        ├── WelcomeScreen.test.ts
        ├── Header.test.ts
        └── LanguageSheet.test.ts
```

**Structure Decision**: New `packages/triage-web` package in the existing monorepo, following the same SvelteKit conventions as `packages/frontend` but with `@sveltejs/adapter-vercel` instead of `adapter-auto`, and no dependencies on Scanbot, JWT, or the Fastify API.

## Constitution Re-Check (Post Phase 1 Design)

| Principle | Status | Notes |
|-----------|--------|-------|
| I. SOLID Design | ✅ PASS | i18n split into detection/store/translations; country validation isolated; components have single responsibilities (Header, LanguageSheet, WelcomeScreen) |
| II. Test-First Development | ✅ PASS | All modules testable: EU-27 validation (pure function), language detection (pure function), language store (reactive), components (testing-library + vitest-axe) |
| III. Simplicity Over Complexity | ✅ PASS | No external i18n framework, no component library, no CMS, no analytics. Static TS modules for translations and country lists |
| IV. File Size Discipline | ✅ PASS | Translation files ~15–20 lines each; components decomposed into Header/LanguageSheet/WelcomeScreen; utility modules are single-purpose |
| V. Deliberate Design | ✅ PASS | Full research → data model → contracts → quickstart pipeline completed before implementation |

## Complexity Tracking

No constitution violations — no entries required.
