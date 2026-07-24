# Implementation Plan: Instructions Screen Fixes & Polish

**Branch**: `013-instructions-screen-fixes` (docs live under `specs/013-instructions-screen-fixes/`; per spec.md header the actual git branch checked out is `012-web-triage-integrations` — no new branch was created, matching the explicit "keep in the same branch" user request) | **Date**: 2026-07-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/013-instructions-screen-fixes/spec.md`

## Summary

Fix/polish pass on the Phase 3 (`012-web-triage-integrations`) Instructions screen: match the approved Figma layout (incl. a new "Start Again" action), render CMS rich-text safely instead of literal markup, contain images in bounded overlays across viewports, show a grey placeholder on animation/image load failure, add `.lottie` file support alongside the existing Lottie JSON format, resolve four specific Svelte/TS build warnings, and add the project's first real Playwright suite (functional + screenshot visual regression) covering every shopper-facing screen in `packages/triage-web`.

## Technical Context

**Language/Version**: TypeScript 5.x (strict), Svelte 4, SvelteKit 2 (Node 22.x / `adapter-vercel`)

**Primary Dependencies**: Existing — `lottie-web`, `@keystatic/core`, `posthog-js`, `@vercel/functions`. New — `@dotlottie/dotlottie-web` (`.lottie` playback), `sanitize-html` (server-side rich-text sanitization), `@playwright/test` + `@types/node` (dev-only)

**Storage**: N/A (no persistence changes; existing `sessionStorage`-backed `flowStore` reused for "Start Again")

**Testing**: Vitest 2 + `@testing-library/svelte` (unit/component, existing) + `vitest-axe` (existing) + **new** `@playwright/test` suite (functional assertions + `toHaveScreenshot()` visual regression) — first real browser-level E2E tooling in this package (see research.md Decision 6)

**Target Platform**: Evergreen mobile & desktop browsers (existing WCAG 2.1 AA target, no new platform)

**Project Type**: Web application — single frontend package (`packages/triage-web`), no backend/API changes

**Performance Goals**: No new performance targets; existing screens must not regress (placeholders MUST NOT introduce layout shift — CLS-neutral, per FR-007)

**Constraints**: 150-line file-size cap (constitution IV); CMS content sanitization MUST run before any `{@html}` rendering (FR-004, XSS/OWASP A03 injection prevention); no new routing/outcome logic (spec Assumptions)

**Scale/Scope**: 4 shopper-facing screens get Playwright coverage (Welcome/Language, Country of Purchase, Trip Details, Instructions); ~6 components touched (`InstructionsScreen`, `CustomsApprovalCarousel`, `LottieBlock`, `LanguageSheet`, new `PlaceholderBox`, new `Sanitized` render helper)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. SOLID**: PASS. Sanitization logic isolated to a single-purpose `lib/content/sanitizeHtml.ts` (used by both CMS content-mapping modules); `.lottie` vs JSON player selection isolated inside `LottieBlock.svelte`'s existing `use:loadLottie` action (callers unchanged); new `PlaceholderBox.svelte` has one job (render a fixed-size neutral box).
- **II. Test-First (NON-NEGOTIABLE)**: PASS, with two documented exceptions. (1) The *new* Playwright visual-baseline screenshots (User Story 6) cannot exist as a "failing test" before implementation by definition (there is no prior baseline image to fail against); the failing-first test for that story is the *functional* Playwright assertions (interactions/content), written and confirmed failing before the corresponding fix lands. (2) Phase 9 Polish's build-warning/dead-code removals (FR-008/FR-009/FR-010) are lint/type-only fixes with no new observable behavior, so no new failing test precedes them — FR-009 instead requires the *existing* automated test suite to keep passing unchanged, and FR-010/SC-004 are verified via a build/typecheck run (T040), not a new unit test. All other stories (US1–US5) follow strict Red→Green: existing Vitest component tests are extended with a new failing assertion before each fix.
- **III. Simplicity/YAGNI**: PASS. Rich-text support scoped to the CMS's already-authored subset (bold/italic/line breaks) via an explicit sanitizer allow-list (contracts/sanitization-allowlist.md) rather than a general Markdown/rich-text engine. `.lottie` detection is a simple file-extension check, not a content-type negotiation layer.
- **IV. File Size Discipline**: PASS, actively enforced — `LottieBlock.svelte` gains a second player branch, so it is split into `LottieBlock.svelte` (JSON, existing behavior) + `DotLottieBlock.svelte` (`.lottie`) + a shared `PlaceholderBox.svelte`, dispatched by a small wrapper, each kept under 150 lines. New Playwright spec files are split one-per-screen (existing convention from Vitest component tests).
- **V. Deliberate Design**: PASS. This plan + research.md document format/library choices before implementation; the constitution's **UI Rules** Figma-MCP gate applies to all layout/styling tasks (US1 layout+Start Again, US3 image overlay sizing) — implementation tasks for those stories MUST start by asking the user to confirm the target Figma frame (nodes `18587:13609`/`18587:13776` per spec.md) before writing CSS, per the "Required Workflow" in the constitution's UI Rules section. No hardcoded colors/spacing/type where a Figma token exists.

No violations requiring the Complexity Tracking table.

## Project Structure

### Documentation (this feature)

```text
specs/013-instructions-screen-fixes/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md         # Phase 1 output (/speckit.plan command)
├── quickstart.md         # Phase 1 output (/speckit.plan command)
├── contracts/            # Phase 1 output (/speckit.plan command)
│   ├── sanitization-allowlist.md
│   └── playwright-coverage.md
├── checklists/
│   └── requirements.md   # (existing)
└── tasks.md              # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

Single existing package, no new packages. All changes confined to `packages/triage-web`:

```text
packages/triage-web/
├── keystatic.config.ts            # unchanged (animationPath already a free-text field; .lottie is just a path ending in .lottie)
├── package.json                   # + @dotlottie/dotlottie-web, sanitize-html (deps); + @playwright/test, @types/node (devDeps)
├── playwright.config.ts           # NEW — webServer: `vite preview`/`vite dev`, projects: mobile (375×812) + desktop (1440×900)
├── src/
│   ├── lib/
│   │   ├── content/
│   │   │   ├── sanitizeHtml.ts            # NEW — allow-list HTML sanitizer (sanitize-html wrapper), used by *.server.ts mappers
│   │   │   ├── customsApprovalSteps.server.ts   # heading/description sanitized before returning
│   │   │   └── routingOutcomeContent.server.ts  # heading/body sanitized before returning
│   │   └── components/
│   │       ├── InstructionsScreen.svelte   # layout/Start Again fixes; {@html}; drop unused `countryCode` export
│   │       ├── CustomsApprovalCarousel.svelte  # {@html}; image overlay sizing; wires PlaceholderBox for image errors
│   │       ├── LottieBlock.svelte          # existing JSON player, unchanged behavior, delegates to PlaceholderBox
│   │       ├── DotLottieBlock.svelte       # NEW — `.lottie` player (@dotlottie/dotlottie-web), same props/fallback contract as LottieBlock
│   │       ├── PlaceholderBox.svelte       # NEW — shared grey placeholder (animation + image failures, FR-007/FR-007c)
│   │       └── LanguageSheet.svelte        # a11y warning fix (documented svelte-ignore + rationale); dead RTL selector removed
│   └── routes/form-scan/[country_code]/instructions/+page.svelte  # drop unused countryCode pass-through
└── tests/
    ├── unit/                       # existing — + sanitizeHtml.test.ts
    ├── component/                  # existing — extended assertions for the above components
    └── e2e/                        # NEW — Playwright specs, one per screen (welcome, country-of-purchase, trip-details, instructions)
        ├── welcome.spec.ts
        ├── country-of-purchase.spec.ts
        ├── trip-details.spec.ts
        ├── instructions.spec.ts
        └── instructions.spec.ts-snapshots/   # committed baseline screenshots
```

**Structure Decision**: No new packages or backend changes. This is a frontend-only fix/polish pass confined to `packages/triage-web`; the only structural addition is `tests/e2e/` (new Playwright suite) and two new small components (`DotLottieBlock.svelte`, `PlaceholderBox.svelte`) kept under the 150-line cap by splitting `LottieBlock.svelte`'s new `.lottie` branch out rather than growing the existing file.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations — table not needed.
