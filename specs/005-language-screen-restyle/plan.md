# Implementation Plan: Language Selection Screen Visual Restyle

**Branch**: `005-language-screen-restyle` | **Date**: 2026-05-23 | **Spec**: [spec.md](spec.md)  
**Input**: Feature specification from `specs/005-language-screen-restyle/spec.md`

## Summary

Project-wide CSS restyle of the SvelteKit frontend: replace all design token values in `tokens.css` with Figma-sourced equivalents, add Inter via Google Fonts `@import` in `app.css`, remove orphaned tokens and their component references, and audit all 15 Svelte files to ensure every `<style>` block references only `tokens.css` custom properties. No logic, props, routing, or event handlers change.

## Technical Context

**Language/Version**: TypeScript 5.x, Svelte 4, CSS3  
**Primary Dependencies**: SvelteKit, Vite, CSS custom properties  
**Storage**: N/A  
**Testing**: Vitest (unit), Playwright (integration)  
**Target Platform**: Web browser (SvelteKit — SSR + CSR)  
**Project Type**: Web application — frontend only  
**Performance Goals**: N/A — restyle only; no runtime logic changes  
**Constraints**: No hard-coded colour/spacing/typography values in component `<style>` blocks; all 15 Svelte files in scope; no logic/prop/event-handler changes; all existing tests pass unmodified  
**Scale/Scope**: 1 global token file (`tokens.css`), 1 global stylesheet (`app.css`), 15 Svelte files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- [x] **I. SOLID Design** — `tokens.css` owns token values; each Svelte component owns its own scoped styles. No new abstractions or cross-file dependencies introduced. Single Responsibility maintained.
- [x] **II. Test-First** — JUSTIFIED EXCEPTION (see Complexity Tracking). Pure CSS restyle; no new behaviour. Existing integration and unit tests serve as the regression contract — they are run before and after each change.
- [x] **III. Simplicity** — Direct token value replacement, one `@import` addition, and targeted component `<style>` block audits. No new utilities, abstractions, or build steps.
- [x] **IV. File Size Discipline** — `tokens.css` will remain under 40 lines. All Svelte component `<style>` blocks are well under 150 lines and will not grow.
- [x] **V. Deliberate Design** — Complete token mapping documented in `research.md` before any implementation task is written.

## Project Structure

### Documentation (this feature)

```text
specs/005-language-screen-restyle/
├── plan.md           ← this file
├── research.md       ← Phase 0 output
├── data-model.md     ← Phase 1 output (token schema)
├── quickstart.md     ← Phase 1 output
└── tasks.md          ← Phase 2 output (/speckit.tasks — not created here)
```

### Source Code (repository root)

```text
packages/frontend/src/
├── app.css                                        ← add Google Fonts @import for Inter
└── lib/
    ├── design-system/
    │   ├── tokens.css                             ← full Figma token replacement; orphans removed
    │   ├── Button.svelte                          ← replace --color-grey-700, --transition-fast refs
    │   └── Card.svelte                            ← replace --color-border ref
    └── components/
        ├── LanguageButton.svelte                  ← replace --color-border ref (primary Figma target)
        ├── LanguageGrid.svelte                    ← token audit (no orphan refs found)
        ├── CookieConsent.svelte                   ← replace --color-border, --radius-sm, --transition-fast
        ├── GdprFooter.svelte                      ← replace --color-border, --color-grey-400/700, --radius-sm, --transition-fast
        ├── ScanSuccess.svelte                     ← token audit
        ├── ScanInstructions.svelte                ← token audit
        ├── ScanError.svelte                       ← token audit
        ├── ScanAlreadyScanned.svelte              ← token audit
        └── FormScanner.svelte                     ← token audit
routes/
    ├── +layout.svelte                             ← token audit
    ├── +page.svelte                               ← replace --color-border, --color-grey-700
    ├── [lang]/[process]/+page.svelte              ← token audit
    └── error/+page.svelte                         ← replace --color-border, --color-grey-700
```

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|--------------------------------------|
| II. Test-First exception | Pure CSS restyle — no new behaviour exists to encode in a failing test. Existing tests are the regression guard. | Introducing Playwright visual-snapshot infrastructure before this restyle would add external dependencies and build complexity, violating III. Simplicity; the spec explicitly requires all existing tests to pass unmodified. |
