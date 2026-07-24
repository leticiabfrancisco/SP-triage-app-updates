# Tasks: Language Selection Screen Visual Restyle

**Input**: Design documents from `specs/005-language-screen-restyle/`  
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, quickstart.md ✓

**Tests**: Constitution Principle II exception applies (documented in plan.md). This is a pure CSS restyle with no new behaviour. No new failing tests are written before implementation. The existing Vitest unit tests and Playwright integration tests serve as the regression contract and are run before and after each phase.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

---

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel with other [P] tasks in the same phase (different files, no shared dependencies)
- **[US#]**: User story this task belongs to
- Exact file paths are included in every task description

---

## Phase 1: Setup (Token Foundation)

**Purpose**: Establish the Figma-mapped token baseline and font loading. All subsequent phases depend on this.

- [x] T001 Run existing test suite to confirm all tests pass before any changes (`pnpm -F frontend test` and `pnpm -F frontend test:integration`)
- [x] T002 Replace all values in `packages/frontend/src/lib/design-system/tokens.css` with Figma-mapped equivalents per `data-model.md` schema; remove orphaned tokens (`--color-grey-400`, `--color-grey-700`, `--radius-sm`, `--radius-lg`, `--transition-fast`, `--transition-base`)
- [x] T003 [P] Add `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap');` at the top of `packages/frontend/src/app.css`

**Checkpoint**: `tokens.css` contains only the 22 Figma-mapped tokens from `data-model.md`. `app.css` imports Inter. Run `pnpm -F frontend test` — tests should still pass (no component refs to orphaned tokens broken yet).

---

## Phase 2: Foundational (Orphaned Token Fixes in Shared Components)

**Purpose**: Remove all references to deleted tokens in shared design-system and utility components. MUST complete before per-story work — these components are used across all screens.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T004 [P] In `packages/frontend/src/lib/design-system/Button.svelte`: replace `var(--color-grey-700)` → `var(--color-text)` (lines 49–50); replace `var(--transition-fast)` → `150ms ease` (line 28)
- [x] T005 [P] In `packages/frontend/src/lib/components/GdprFooter.svelte`: replace `var(--color-grey-700)` → `var(--color-text)` (line 54); replace `var(--color-grey-400)` usage → `var(--color-text)` with `opacity: 0.6` on the element (line 64); replace `var(--radius-sm)` → `var(--radius-md)` (line 60); replace `var(--transition-fast)` → `150ms ease` (line 50)
- [x] T006 [P] In `packages/frontend/src/lib/components/CookieConsent.svelte`: replace `var(--radius-sm)` → `var(--radius-md)` (line 67); replace `var(--transition-fast)` → `150ms ease` (line 70)
- [x] T007 [P] Audit `packages/frontend/src/lib/design-system/Card.svelte` — confirm `var(--color-border)` is the only token reference (line 12) and it is valid; confirm no hard-coded colour, spacing, or typography values exist in the `<style>` block

**Checkpoint**: Run `pnpm -F frontend test` — all tests pass. No dangling custom property references remain in Button, GdprFooter, CookieConsent, or Card.

---

## Phase 3: User Story 1 — Visually Updated Language Screen (Priority: P1) 🎯 MVP

**Goal**: The language selection screen renders with the Figma-specified Inter typeface, near-black colour scheme, and updated spacing/border/radius values. All visual properties flow from `tokens.css`.

**Independent Test**: Open the language selection screen in a browser, compare side-by-side with the Figma reference frame (node "PP", 14407:18427). Confirm colour, typeface, font weight, spacing, corner radii, hover state, and focus ring all match the Figma design.

- [x] T008 [P] [US1] Audit `packages/frontend/src/lib/components/LanguageButton.svelte` — confirm all `<style>` references use valid `tokens.css` tokens only (`--color-surface`, `--color-text`, `--color-border`, `--radius-md`, `--space-4`, `--font-family`, `--font-size-base`); confirm no hard-coded values; **verify interactive states match research.md Decision 6**: hover → bg `#18181b` / text `#ffffff`; focus-visible → `2px solid #18181b` outline; no edit expected if audit passes
- [x] T009 [P] [US1] Audit `packages/frontend/src/lib/components/LanguageGrid.svelte` — confirm all `<style>` references use valid `tokens.css` tokens only (`--space-3`, `--space-4`, `--space-2`, `--space-3`, `--font-family`, `--font-size-sm`, `--color-text`); confirm no hard-coded values; no edit expected if audit passes
- [x] T010 [US1] In `packages/frontend/src/routes/+page.svelte`: replace `var(--color-grey-700)` → `var(--color-text)` (line 83); confirm `var(--color-border)` (line 65) is valid (token kept, value auto-updated); audit entire `<style>` block for any remaining hard-coded colour, spacing, or typography values
- [x] T011 [US1] Visually verify the language selection screen in a browser against the Figma reference: background `#fafafa`, button border `rgba(3,7,18,0.50)`, text `#18181b`, Inter typeface, `--radius-md` corners, hover colour inversion, visible focus ring; run `pnpm -F frontend test`

**Checkpoint**: User Story 1 is independently verifiable. The language selection screen matches the Figma reference and all tests pass.

---

## Phase 4: User Story 2 — Responsive Layout Preserved (Priority: P2)

**Goal**: Confirm the 2-column → 4-column grid reflow still works correctly at the existing breakpoint after the token update.

**Independent Test**: Resize the browser from 320 px to 1440 px and confirm the grid reflows at 480 px.

- [x] T012 [US2] Verify in browser at 320 px viewport: language buttons render in 2-column grid with updated visual style; verify at 480 px+: 4-column grid renders correctly; confirm `grid-template-columns` breakpoint in `LanguageGrid.svelte` is unchanged; document pass/fail — no code change expected

**Checkpoint**: Responsive layout verified. No regressions introduced by the token update.

---

## Phase 5: User Story 3 — RTL Languages Render Correctly (Priority: P3)

**Goal**: Confirm RTL language buttons and the "Show more" toggle render correctly with no visual regression after the restyle.

**Independent Test**: View an RTL language button and confirm text is right-aligned, layout flows right-to-left, and the chevron appears on the correct side.

- [x] T013 [US3] Verify RTL rendering: confirm `[dir="rtl"]` overrides in `LanguageGrid.svelte` and `LanguageButton.svelte` still apply correctly after token update (direction, text-align, flex-direction for toggle); document pass/fail — no code change expected

**Checkpoint**: RTL layout verified. All three user stories are independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Complete the project-wide token audit; fix the one remaining orphan reference in the error page; confirm final test suite health.

- [x] T014 [P] In `packages/frontend/src/routes/error/+page.svelte`: replace `var(--color-grey-700)` → `var(--color-text)` (line 46); confirm `var(--color-border)` (line 27) is valid (auto-updated); audit `<style>` block for remaining hard-coded values
- [x] T015 [P] Audit `packages/frontend/src/lib/components/ScanSuccess.svelte` — confirm no hard-coded colour, spacing, or typography values; all token refs valid
- [x] T016 [P] Audit `packages/frontend/src/lib/components/ScanInstructions.svelte` — confirm no hard-coded colour, spacing, or typography values; all token refs valid
- [x] T017 [P] Audit `packages/frontend/src/lib/components/ScanError.svelte` — confirm no hard-coded colour, spacing, or typography values; all token refs valid
- [x] T018 [P] Audit `packages/frontend/src/lib/components/ScanAlreadyScanned.svelte` — confirm no hard-coded colour, spacing, or typography values; all token refs valid
- [x] T019 [P] Audit `packages/frontend/src/lib/components/FormScanner.svelte` — confirm no hard-coded colour, spacing, or typography values; all token refs valid
- [x] T020 [P] Audit `packages/frontend/src/routes/+layout.svelte` — confirm no hard-coded colour, spacing, or typography values; all token refs valid
- [x] T021 [P] Audit `packages/frontend/src/routes/[lang]/[process]/+page.svelte` — confirm no hard-coded colour, spacing, or typography values; all token refs valid
- [x] T022 Run the complete quickstart.md verification checklist: `pnpm -F frontend test` (Vitest) and `pnpm -F frontend test:integration` (Playwright) — confirm SC-002 (all tests pass unmodified)

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1: Setup          → no dependencies; T002 ∥ T003
Phase 2: Foundational   → depends on T002+T003; T004 ∥ T005 ∥ T006 ∥ T007
Phase 3: US1 (P1)       → depends on Phase 2; T008 ∥ T009 → T010 → T011
Phase 4: US2 (P2)       → depends on T011
Phase 5: US3 (P3)       → depends on T011; can run ∥ with Phase 4
Phase 6: Polish         → T014–T021 depend on Phase 2 (can start ∥ after Phase 2);
                          T022 depends on all preceding tasks
```

### User Story Dependencies

- **US1 (P1)**: Can start after Phase 2 — no dependencies on US2 or US3
- **US2 (P2)**: Can start after US1 (Phase 3) is complete — requires the language screen be visually verified first
- **US3 (P3)**: Can start after US1 (Phase 3) is complete — can run in parallel with US2

### Parallel Execution Examples

**Phase 2** (run all simultaneously — different files):
```
T004 (Button.svelte) ∥ T005 (GdprFooter.svelte) ∥ T006 (CookieConsent.svelte) ∥ T007 (Card.svelte)
```

**Phase 3** (T008+T009 simultaneously, then T010):
```
T008 (LanguageButton audit) ∥ T009 (LanguageGrid audit) → T010 (+page.svelte) → T011 (visual verify)
```

**Phase 6** (run all audits simultaneously):
```
T014 ∥ T015 ∥ T016 ∥ T017 ∥ T018 ∥ T019 ∥ T020 ∥ T021 → T022 (final test run)
```

---

## Implementation Strategy

### MVP Scope: User Story 1 only (Phases 1–3)

Completing Phase 1 + Phase 2 + Phase 3 delivers a fully working, visually updated language selection screen with no orphaned token references in any shared component — independently demonstrable to a designer against the Figma reference.

### Incremental Delivery

| After | Deliverable |
|---|---|
| Phase 1 | New token values active; Inter loaded |
| Phase 2 | All shared components use valid tokens; no dangling refs |
| Phase 3 (MVP) | Language screen visually matches Figma; all tests pass |
| Phase 4 | Responsive layout confirmed unregressed |
| Phase 5 | RTL rendering confirmed unregressed |
| Phase 6 | Complete project-wide token audit; final test clean bill of health |

---

## Summary

| Metric | Value |
|---|---|
| Total tasks | 22 |
| Phase 1 (Setup) | 3 tasks |
| Phase 2 (Foundational) | 4 tasks |
| Phase 3 US1 (P1) | 4 tasks |
| Phase 4 US2 (P2) | 1 task |
| Phase 5 US3 (P3) | 1 task |
| Phase 6 (Polish) | 9 tasks |
| Parallelisable tasks | 17 of 22 |
| Files requiring edits | 7 (tokens.css, app.css, Button, GdprFooter, CookieConsent, +page.svelte, error/+page.svelte) |
| Files requiring audit only | 10 (Card, LanguageButton, LanguageGrid, Scan*, FormScanner, +layout, [lang]/[process]) |
| Suggested MVP | Phases 1–3 (11 tasks) |
