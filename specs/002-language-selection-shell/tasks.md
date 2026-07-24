# Tasks: Language Selection Shell

**Input**: Design documents from `specs/002-language-selection-shell/`
**Prerequisites**: [plan.md](plan.md) (required), [spec.md](spec.md) (required), [research.md](research.md), [data-model.md](data-model.md), [contracts/lang-select.json](contracts/lang-select.json)

**Tests**: Per the constitution (Principle II: Test-First), tests are **MANDATORY** and MUST be written before implementation. Tests MUST be confirmed failing before any implementation task begins.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no blocking dependencies on in-progress tasks)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths are included in every task description

---

## Phase 1: Setup

**Purpose**: Create directory structure for new files — the existing monorepo needs no package or config changes.

- [X] T001 Create new directories `packages/frontend/src/lib/i18n/` and `packages/frontend/src/routes/[lang]/[process]/`

---

## Phase 2: Foundational — Language Data Module

**Purpose**: `languages.ts` and `rtl.ts` are shared by all four user stories. No user story can be implemented until these exist.

**⚠️ CRITICAL**: Write tests first. Confirm they fail. Then implement.

### Tests — Write First and Confirm Failing

- [X] T002 Write failing unit tests for language definitions in `packages/frontend/tests/unit/languages.test.ts` — assert: exactly 10 languages, 8 with `initial: true`, exactly 1 with `dir: 'rtl'` (ar), all codes unique, VALID_PROCESSES contains exactly `['form-scan', 'kiosk-verification']`
- [X] T003 [P] Write failing unit tests for RTL utility in `packages/frontend/tests/unit/rtl.test.ts` — assert: `isRtl('ar')` → true, `isRtl('en')` → false, `isRtl('zh-Hans')` → false, `isRtl('')` → false

### Implementation

- [X] T004 [P] Implement `packages/frontend/src/lib/i18n/languages.ts` — export `Language` interface, `LANGUAGES` array (10 entries), `VALID_PROCESSES` constant (`['form-scan', 'kiosk-verification']`), and `ValidProcess` type
- [X] T005 [P] Implement `packages/frontend/src/lib/i18n/rtl.ts` — export `isRtl(langCode: string): boolean` using a `Set` of RTL codes (`ar`, `he`, `fa`, `ur`)

**Checkpoint**: Run `pnpm --filter frontend test -- languages.test.ts rtl.test.ts` — both test files must pass before proceeding.

---

## Phase 3: User Story 1 — Token Validation and Error Handling (Priority: P1) 🎯 MVP

**Goal**: Every shopper with a missing, invalid, expired, or process-invalid token is redirected to `/error` server-side. A valid token renders the (not yet styled) language selection page.

**Independent Test**: Request the landing page with no token, invalid token, expired token, valid form-scan token, valid kiosk-verification token, and unknown-process token — verify redirect vs. 200 for each, without any UI or routing logic needed.

### Tests — Write First and Confirm Failing ⚠️

> **Constitution II**: Write these tests, run them, confirm they FAIL, then begin implementation.

- [X] T006 [US1] Write failing integration tests for root route in `packages/frontend/tests/integration/root-route.test.ts` — 8 cases: `GET /` (no token) → 302 /error; `GET /?t=` (empty) → 302 /error; `GET /?t=%20` (whitespace-only) → 302 /error; `GET /?t=bad` (invalid JWT) → 302 /error; `GET /?t={expired}` → 302 /error; `GET /?t={unknown-process}` → 302 /error; `GET /?t={valid-form-scan}` → 200; `GET /?t={valid-kiosk}` → 200

### Implementation

- [X] T007 [US1] Implement `packages/frontend/src/routes/+page.server.ts` — import `decodeToken` from `$lib/jwt/validate` and `VALID_PROCESSES` from `$lib/i18n/languages`; `.trim()` the token before the absence check (whitespace-only treated as missing); redirect to `/error` if token absent/empty/whitespace; redirect if `decodeToken` returns null; redirect if process not in `VALID_PROCESSES`; return `{ token, process }` — note: this guard also satisfies US3 AC3 (unrecognised process redirects before any language tap is possible)

**Checkpoint**: Run `pnpm --filter frontend test -- root-route.test.ts` — all 7 cases pass. US1 is independently testable.

---

## Phase 4: User Story 2 — Language Selection Page Display (Priority: P2)

**Goal**: A shopper with a valid token sees the complete language selection page: Planet logo, heading, subheading, 8-button language grid, "Show more" section with 2 additional languages, WCAG 2.1 AA compliant, mobile-first, correct design tokens.

**Independent Test**: Render `/?t={valid_token}` and verify all visual elements, all 8 initial language buttons, "Show more" expand behaviour, correct styling (background, card, button outline), and accessibility properties — without navigation behaviour needed.

### Tests — Write First and Confirm Failing ⚠️

> **Constitution II**: Write these tests, run them, confirm they FAIL, then begin implementation.

- [X] T008 [US2] Write failing component tests for `LanguageButton` in `packages/frontend/tests/unit/language-button.test.ts` — assert: renders label text; has `lang` and `dir` HTML attributes matching the language object; has `aria-label` containing the label; fires `onSelect` callback with correct language on click; fires on Enter key
- [X] T009 [P] [US2] Write failing component tests for `LanguageGrid` in `packages/frontend/tests/unit/language-grid.test.ts` — assert: renders exactly 8 buttons initially; does not render `fr` or `ja` before toggle; "Show more" button is present and keyboard-accessible; after tap, `fr` and `ja` buttons appear; `onSelect` fires correctly from both initial and expanded grids

### Implementation

- [X] T010 [P] [US2] Implement `packages/frontend/src/lib/components/LanguageButton.svelte` — `<button>` element; props: `language: Language`, `onSelect: (l: Language) => void`; attributes: `lang={language.code}`, `dir={language.dir}`, `aria-label`; styles using `--color-surface`, `--color-text`, `--color-border`, `--radius-md`, hover/focus-visible state; file ≤ 45 lines
- [X] T011 [US2] Implement `packages/frontend/src/lib/components/LanguageGrid.svelte` — import `LANGUAGES` from `$lib/i18n/languages`; `let showMore = false`; initial grid of 8 (`initial: true`) `LanguageButton` components; "Show more languages" toggle button; conditional expanded grid of 2 (`initial: false`) buttons; 2-column mobile grid, 4-column ≥480px; prop: `onSelect`; file ≤ 95 lines
- [X] T012 [US2] Implement `packages/frontend/src/routes/+page.svelte` — page background `--color-background`; Planet `·P` logo at top and bottom; heading "Get your Tax Free form"; subheading "Quick and easy refunds for international shoppers"; white card (`--color-surface`) with globe icon (🌐) and "Select your language" label; `<LanguageGrid {onSelect}>`; `GdprFooter` already in layout; file ≤ 90 lines

**Checkpoint**: Run `pnpm --filter frontend test -- language-button.test.ts language-grid.test.ts` — all component tests pass. Verify page renders at `/?t={valid_token}` with all 8 buttons visible.

---

## Phase 5: User Story 3 — Language Selection and Routing (Priority: P3)

**Goal**: Tapping any language button immediately navigates to `/{lang}/{process}?t={jwt}`, with the process route guard validating the URL parameters before the process page renders. An unrecognised lang or process-mismatch redirects to `/error`.

**Independent Test**: Tap each language button on the displayed page and verify the resulting URL matches `/{lang}/{process}?t={jwt}` exactly. Run `GET /en/form-scan?t={valid}` → 200, `GET /xx/form-scan?t={valid}` → 302, `GET /en/unknown?t={valid}` → 302.

### Tests — Write First and Confirm Failing ⚠️

> **Constitution II**: Write these tests, run them, confirm they FAIL, then begin implementation.

- [X] T013 [US3] Write failing integration tests for process route guard in `packages/frontend/tests/integration/process-route.test.ts` — 5 cases: `GET /en/form-scan?t={valid}` → 200; `GET /ar/kiosk-verification?t={valid}` → 200 with `language.dir === 'rtl'`; `GET /xx/form-scan?t={valid}` → 302 /error (invalid lang); `GET /en/unknown-process?t={valid}` → 302 /error; `GET /en/form-scan` (no token) → 302 /error

### Implementation

- [X] T014 [P] [US3] Implement `packages/frontend/src/routes/[lang]/[process]/+page.server.ts` — import `LANGUAGES`, `VALID_PROCESSES` from `$lib/i18n/languages` and `decodeToken` from `$lib/jwt/validate`; redirect if no token; find language by code (redirect if not found); decode payload (redirect if null); redirect if `payload.process !== process` or process not in `VALID_PROCESSES`; return `{ token, language, process }`; file ≤ 35 lines
- [X] T015 [P] [US3] Implement `packages/frontend/src/routes/[lang]/[process]/+page.svelte` — minimal placeholder rendering `data.language.label` and `data.process`; confirms guard passed; file ≤ 20 lines
- [X] T016 [US3] Wire `selectLanguage()` in `packages/frontend/src/routes/+page.svelte` — import `goto` from `$app/navigation`; add `function selectLanguage(lang: Language)` that calls `goto(\`/${lang.code}/${data.process}?t=${data.token}\`)`; pass as `onSelect` prop to `LanguageGrid`

**Checkpoint**: Run `pnpm --filter frontend test -- process-route.test.ts` — all 5 cases pass. Tap "English" on `/?t={valid_form_scan}` — browser navigates to `/en/form-scan?t={token}`.

---

## Phase 6: User Story 4 — Right-to-Left Language Support (Priority: P4)

**Goal**: When Arabic is selected, `dir="rtl"` is set on `<html>` before navigation, and the language grid layout adapts correctly under RTL.

**Independent Test**: On the language page, select Arabic — verify `document.documentElement.dir` is set to `'rtl'` before `goto()` fires. Select English — verify `'ltr'`.

### Tests — Write First and Confirm Failing ⚠️

> **Constitution II**: Write these tests, run them, confirm they FAIL, then begin implementation.

- [X] T017 [US4] Write failing RTL unit tests in `packages/frontend/tests/unit/language-page.test.ts` — assert: calling `selectLanguage({ code: 'ar', dir: 'rtl', ... })` sets `document.documentElement.getAttribute('dir')` to `'rtl'`; calling with `{ code: 'en', dir: 'ltr', ... }` sets `'ltr'`

### Implementation

- [X] T018 [US4] Set `document.documentElement.dir = lang.dir` inside `selectLanguage()` before `goto()` in `packages/frontend/src/routes/+page.svelte`
- [X] T019 [P] [US4] Add `[dir="rtl"]` CSS rules in `packages/frontend/src/lib/components/LanguageGrid.svelte` — language button text right-aligned (`text-align: right`); grid column order reads right-to-left; "Show more" toggle chevron positioned on the left side; verify card layout does not overflow or break at any mobile viewport width

**Checkpoint**: Run `pnpm --filter frontend test -- language-page.test.ts` — RTL tests pass. Select Arabic on the live page — verify `<html dir="rtl">` is set before navigation.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Verify non-functional requirements and confirm all existing Iteration 1 tests pass.

- [ ] T020 [P] Run WCAG 2.1 AA accessibility audit on `http://localhost:5173/?t={valid_token}` using browser DevTools Accessibility panel — resolve all critical violations until zero critical violations remain (SC-005); investigate and resolve serious violations as best-effort; also verify responsive layout at 375×667 (iPhone SE) and 390×844 (iPhone 14) viewports — confirm all 8 buttons visible and grid columns correct (FR-011, FR-012, SC-005)
- [ ] T021 [P] Verify page load performance budget — throttle browser DevTools Network to Slow 3G, load `/?t={valid_token}`, confirm DOMContentLoaded ≤ 2s (SC-002); also tap a language button and confirm browser navigates within 300ms using DevTools Performance tab or Navigation Timing API (SC-004)
- [ ] T023 [P] Verify SC-003 mobile viewport visibility — load `/?t={valid_token}` at 375×667 (iPhone SE) and 390×844 (iPhone 14) using browser DevTools device emulation; confirm all 8 initial language buttons are fully visible without vertical scrolling at both viewport sizes (SC-003)
- [X] T022 Run full frontend test suite `pnpm --filter frontend test` — confirm all 23 new tasks' tests pass AND all pre-existing Iteration 1 tests (`cookie-consent.test.ts`, `design-system.test.ts`, `error-page.test.ts`, `gdpr-footer.test.ts`, `jwt-validate.test.ts`) continue to pass (FR-015, SC-006)

---

## Dependencies

```
T001 → T002, T003
T002 → T004         (languages.ts tests must fail first)
T003 → T005         (rtl.ts tests must fail first)
T004, T005 → T006   (VALID_PROCESSES needed in integration test)
T006 → T007         (integration tests must fail first)
T007 → T008, T009   (root route needed before page component tests)
T008 → T010         (LanguageButton tests must fail first)
T009 → T011         (LanguageGrid tests must fail first)
T010 → T011         (LanguageGrid uses LanguageButton)
T011 → T012         (+page.svelte uses LanguageGrid)
T012 → T013         (page must exist for process route tests)
T013 → T014, T015   (guard tests must fail first)
T014, T015 → T016   (placeholder page must exist before wiring goto())
T016 → T017         (selectLanguage() must exist before RTL test)
T017 → T018, T019   (RTL tests must fail first)
T018, T019 → T020, T021, T023
T020, T021, T023 → T022
```

## Parallel Execution Examples

### Phase 2 (Foundational) — Maximum parallelism
```
T002 ∥ T003    (write both test files simultaneously)
     ↓
T004 ∥ T005    (implement both modules simultaneously)
```

### Phase 4 (US2) — Partial parallelism
```
T008 ∥ T009    (write both component test files simultaneously)
     ↓
T010           (LanguageButton — no LanguageGrid dependency)
     ↓
T011           (LanguageGrid imports LanguageButton)
     ↓
T012           (+page.svelte imports LanguageGrid)
```

### Phase 5 (US3) — Implementation parallelism
```
T013
  ↓
T014 ∥ T015    (guard server and placeholder page are independent)
  ↓
T016           (wires goto() using both guard data and page)
```

### Phase 6 (US4) — Partial parallelism
```
T017
  ↓
T018 ∥ T019    (dir attribute wiring and CSS RTL rules are independent)
```

### Phase 7 (Polish) — Full parallelism
```
T020 ∥ T021 ∥ T023    (audit, performance check, and viewport check are independent)
  ↓
T022           (full regression run confirms everything together)
```

## Implementation Strategy

**MVP**: Phases 1–3 (T001–T007) deliver US1 independently — the security gate is in place and all invalid tokens redirect to `/error`. This increment has no visible UI for valid tokens (page renders empty), but is fully integration-tested.

**First user-visible increment**: Phases 1–4 (T001–T012) — shoppers see the complete language selection page with all 8 language buttons and "Show more" expansion. Navigation is not yet wired.

**Complete flow**: Phases 1–6 (T001–T019) — end-to-end journey from QR scan to process page, with RTL support for Arabic.

**Delivery order**: Implement phases sequentially. Within each phase, exploit parallel opportunities noted above.
