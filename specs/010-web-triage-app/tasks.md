# Tasks: Web Triage App — Phase 1 Foundation

**Input**: Design documents from `/specs/010-web-triage-app/`

**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/routes.md, quickstart.md

**Tests**: Included — Constitution Principle II (Test-First Development) is NON-NEGOTIABLE.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US4)
- Include exact file paths in descriptions

## Path Conventions

- **Package root**: `packages/triage-web/`
- **Source**: `packages/triage-web/src/`
- **Tests**: `packages/triage-web/tests/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization — scaffold the `packages/triage-web` SvelteKit package with Vercel adapter, testing tools, and monorepo integration.

- [X] T001 Create `packages/triage-web/package.json` with dependencies: @sveltejs/kit, @sveltejs/adapter-vercel, svelte, accept-language-parser, vitest, @testing-library/svelte, vitest-axe, jsdom
- [X] T002 Create `packages/triage-web/svelte.config.js` with adapter-vercel configuration
- [X] T003 [P] Create `packages/triage-web/vite.config.ts` with Vitest configuration and svelte plugin
- [X] T004 [P] Create `packages/triage-web/tsconfig.json` extending SvelteKit defaults
- [X] T005 [P] Create `packages/triage-web/vercel.json` with framework preset and install command (`cd ../.. && pnpm install --frozen-lockfile`)
- [X] T006 Create `packages/triage-web/src/app.html` with dynamic `lang` and `dir` attributes on `<html>` element
- [X] T007 [P] Create `packages/triage-web/src/app.css` with mobile-first base styles (360px viewport target, RTL support)
- [X] T008 Install dependencies from monorepo root with `pnpm install`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core type definitions, constants, and test infrastructure that ALL user stories depend on.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T009 [P] Create `packages/triage-web/tests/setup.ts` with vitest-axe matchers and jsdom environment config
- [X] T010 [P] Create `packages/triage-web/src/lib/i18n/languages.ts` defining `SupportedLanguage` type and the 7-language array (en, fr, de, es, it, pt, ar) with code, label, and dir properties per data-model.md
- [X] T011 [P] Create `packages/triage-web/src/lib/countries/eu27.ts` exporting `EU_27_CODES` Set and `isValidEU27` function with 27 member state codes per data-model.md
- [X] T012 [P] Create `packages/triage-web/src/lib/i18n/translations/en.ts` exporting the English translation bundle inline (guaranteed fallback) with all TranslationKey entries per contracts/routes.md

**Checkpoint**: Foundation ready — types, constants, and test setup in place. User story implementation can begin.

---

## Phase 3: User Story 1 — Shopper Accesses Triage App via QR Code (Priority: P1) 🎯 MVP

**Goal**: A shopper scans a QR code linking to `/form-scan/{country_code}` and the app loads with the country code captured as a route parameter. Invalid codes show a branded error screen.

**Independent Test**: Navigate to `/form-scan/es` → welcome page loads. Navigate to `/form-scan/invalid` → error page loads with guidance.

### Tests for User Story 1 ⚠️ RED FIRST

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [X] T013 [P] [US1] Unit test for EU-27 validation in `packages/triage-web/tests/unit/eu27.test.ts` — valid codes return true, invalid/missing return false, case-insensitive
- [X] T014 [P] [US1] Component test for error screen in `packages/triage-web/tests/component/ErrorScreen.test.ts` — renders error heading, message, and retailer guidance; passes axe accessibility check

### Implementation for User Story 1

- [X] T015 [US1] Create `packages/triage-web/src/routes/form-scan/[country_code]/+page.ts` load function — validates country_code against EU-27 set, returns `{ countryCode, valid }` per contracts/routes.md
- [X] T016 [US1] Create `packages/triage-web/src/routes/form-scan/[country_code]/+page.svelte` — renders welcome or error state based on `valid` flag from load data
- [X] T017 [US1] Create `packages/triage-web/src/lib/components/ErrorScreen.svelte` — displays translated error title, message, and retailer guidance when country code is invalid
- [X] T018a [US1] Create `packages/triage-web/src/routes/form-scan/+page.ts` and `+page.svelte` — catch-all for bare `/form-scan/` path, renders same branded error screen as invalid country codes (per spec Edge Cases resolution)

**Checkpoint**: App resolves QR code URL, validates country code, renders appropriate screen. US1 independently testable.

---

## Phase 4: User Story 2 — Shopper Sees App in Their Language (Priority: P1) 🎯 MVP

**Goal**: The app auto-detects the shopper's preferred language from browser settings and renders all UI text in that language. Falls back to English for unsupported languages.

**Independent Test**: Set browser language to French → all text renders in French. Set to Japanese (unsupported) → renders in English.

### Tests for User Story 2 ⚠️ RED FIRST

- [X] T018 [P] [US2] Unit test for language detection in `packages/triage-web/tests/unit/detection.test.ts` — detects first supported language from navigator.languages, handles base-code normalization (en-US → en), falls back to 'en' for unsupported
- [X] T019 [P] [US2] Unit test for language store in `packages/triage-web/tests/unit/store.test.ts` — initializes from detection result, provides current language reactively, exposes translation strings for current language
- [X] T020 [P] [US2] Unit test for languages module in `packages/triage-web/tests/unit/languages.test.ts` — validates all 7 languages have code/label/dir, codes are unique, dir values are valid

### Implementation for User Story 2

- [X] T021 [US2] Create `packages/triage-web/src/lib/i18n/detection.ts` — implements browser language detection algorithm per contracts/routes.md: localStorage → navigator.languages (normalized) → 'en' fallback
- [X] T022 [US2] Create `packages/triage-web/src/lib/i18n/store.ts` — Svelte writable store for current language code, initializes via detection module, provides reactive access to current TranslationBundle and language direction
- [X] T023 [P] [US2] Create `packages/triage-web/src/lib/i18n/translations/fr.ts` — French translation bundle with all TranslationKey entries
- [X] T024 [P] [US2] Create `packages/triage-web/src/lib/i18n/translations/de.ts` — German translation bundle with all TranslationKey entries
- [X] T025 [P] [US2] Create `packages/triage-web/src/lib/i18n/translations/es.ts` — Spanish translation bundle with all TranslationKey entries
- [X] T026 [P] [US2] Create `packages/triage-web/src/lib/i18n/translations/it.ts` — Italian translation bundle with all TranslationKey entries
- [X] T027 [P] [US2] Create `packages/triage-web/src/lib/i18n/translations/pt.ts` — Portuguese translation bundle with all TranslationKey entries
- [X] T028 [P] [US2] Create `packages/triage-web/src/lib/i18n/translations/ar.ts` — Arabic translation bundle with all TranslationKey entries
- [X] T029 [US2] Integrate i18n store into `packages/triage-web/src/routes/form-scan/[country_code]/+page.svelte` — bind all UI text to translation store, set `<html lang>` and `<html dir>` reactively

**Checkpoint**: App auto-detects language from browser, renders all text from translation bundles, falls back to English. US2 independently testable.

---

## Phase 5: User Story 3 — Shopper Changes Language Manually (Priority: P2)

**Goal**: A shopper opens a language selector bottom sheet, picks a language, and the UI immediately re-renders. The selection persists across page reloads via localStorage.

**Independent Test**: Open language sheet → select Spanish → all text updates. Reload → app loads in Spanish.

### Tests for User Story 3 ⚠️ RED FIRST

- [X] T030 [P] [US3] Component test for LanguageSheet in `packages/triage-web/tests/component/LanguageSheet.test.ts` — renders all 7 languages with native names, shows current selection indicator, calls change handler on selection, passes axe accessibility check, traps focus when open
- [X] T031 [P] [US3] Unit test for localStorage persistence in `packages/triage-web/tests/unit/store.test.ts` (extend) — persists selection to localStorage key `triage-web-lang`, reads from localStorage on init, degrades gracefully when localStorage throws

### Implementation for User Story 3

- [X] T032 [US3] Create `packages/triage-web/src/lib/components/LanguageSheet.svelte` — bottom sheet dialog listing all supported languages with native names, visual indicator for current selection, uses `<dialog>` with `.showModal()` for accessibility, CSS slide-up animation, RTL-safe
- [X] T033 [US3] Add localStorage persistence to `packages/triage-web/src/lib/i18n/store.ts` — safeGetItem/safeSetItem wrappers with try/catch, persist on language change, read on initialization (priority over browser detection)
- [X] T034 [US3] Add language selector trigger to `packages/triage-web/src/routes/form-scan/[country_code]/+page.svelte` — button in header area that opens the LanguageSheet, updates store on selection

**Checkpoint**: Shopper can manually change language, selection persists across reloads. US3 independently testable.

---

## Phase 6: User Story 4 — Welcome Screen Communicates Purpose (Priority: P2)

**Goal**: The welcome screen displays Planet branding, a heading, subtitle, three benefit steps with icons, and a "Start" CTA button — all matching the Figma design at 360px mobile viewport.

**Independent Test**: Load `/form-scan/es` → verify branded header, heading, subtitle, 3 steps, CTA button render correctly.

### Tests for User Story 4 ⚠️ RED FIRST

- [X] T035 [P] [US4] Component test for WelcomeScreen in `packages/triage-web/tests/component/WelcomeScreen.test.ts` — renders heading, subtitle, three benefit items, CTA button; all text from translation keys; passes axe accessibility check
- [X] T036 [P] [US4] Component test for Header in `packages/triage-web/tests/component/Header.test.ts` — renders logo with alt text, language selector button; passes axe accessibility check

### Implementation for User Story 4

- [X] T037 [P] [US4] Add `packages/triage-web/static/logo.svg` — Planet/Shopper Portal logo asset
- [X] T038 [US4] Create `packages/triage-web/src/lib/components/Header.svelte` — displays "Shopper Portal from Planet" logo, language selector trigger button, back button (no-op for Phase 1 since it's the first screen)
- [X] T039 [US4] Create `packages/triage-web/src/lib/components/WelcomeScreen.svelte` — heading, subtitle, three benefit steps with icons, "Start" CTA button; all text sourced from i18n store; mobile-first layout at 360px
- [X] T040 [US4] Integrate Header and WelcomeScreen into `packages/triage-web/src/routes/form-scan/[country_code]/+page.svelte` — compose full welcome page layout with header, welcome content, and CTA

**Checkpoint**: Welcome screen matches Figma design, all text is translated, branding is correct. US4 independently testable.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Accessibility validation, RTL support verification, build integrity, and deployment readiness.

- [X] T041 [P] Verify all component tests pass axe accessibility checks in `packages/triage-web/tests/component/*.test.ts`
- [X] T042 [P] Verify RTL layout renders correctly for Arabic — `<html dir="rtl">` set, components mirror appropriately
- [X] T043 Verify production build succeeds with `pnpm build` in `packages/triage-web/`
- [X] T044 Run quickstart.md validation scenarios 1–9 against dev server
- [X] T045 [P] Verify no hardcoded UI strings in any `.svelte` component file — all text sourced from i18n store (SC-003)
- [X] T046 Configure Vercel project: set root directory to `packages/triage-web`, connect GitHub integration, verify preview deployment triggers on PR (FR-002, SC-005)
- [X] T047 [P] Run Lighthouse audit against production build preview URL with simulated 4G (1.6 Mbps, 150ms RTT) — verify Time to Interactive < 3s (SC-001)
- [X] T048 [P] Manually verify app loads and functions correctly on Safari (iOS 17+) and Chrome (Android 120+) — document results (SC-007)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Foundational (Phase 2) — No other story dependencies
- **US2 (Phase 4)**: Depends on Foundational (Phase 2) — Can proceed in parallel with US1
- **US3 (Phase 5)**: Depends on US2 (extends the i18n store with persistence and manual override)
- **US4 (Phase 6)**: Depends on US1 (route must exist) — Can proceed in parallel with US2
- **Polish (Phase 7)**: Depends on all user stories being complete

### User Story Dependencies

```
Phase 2 (Foundational)
    ├── US1 (Route + Validation) ──────────────┐
    │                                           ├── Phase 7 (Polish)
    ├── US2 (i18n Detection) ─── US3 (Manual) ─┤
    │                                           │
    └── US4 (Welcome Screen) ──────────────────┘
```

- **US1 ↔ US2**: Independent — can proceed in parallel
- **US3 → US2**: US3 extends the store created in US2
- **US4 → US1**: US4 needs the route from US1 to render into

### Within Each User Story

1. Tests MUST be written and confirmed FAILING before implementation (Red)
2. Implementation iterates until tests pass (Green)
3. Refactor only while tests remain green

### Parallel Opportunities

- **Phase 1**: T003, T004, T005, T007 can all run in parallel
- **Phase 2**: T009, T010, T011, T012 can all run in parallel
- **Phase 3**: T013, T014 (tests) in parallel; then T015 → T016 → T017 sequentially
- **Phase 4**: T018, T019, T020 (tests) in parallel; T023–T028 (translation files) in parallel
- **Phase 5**: T030, T031 (tests) in parallel
- **Phase 6**: T035, T036 (tests) in parallel; T037 in parallel with other implementation
- **Phase 7**: T041, T042, T045 in parallel

---

## Parallel Example: User Story 2

```
T018 ─┐                    T023 ─┐
T019 ─┼─ [wait] ── T021 ──T024 ─┤
T020 ─┘            T022 ──T025 ─┼── T029
                           T026 ─┤
                           T027 ─┤
                           T028 ─┘
```

Tests (T018–T020) run in parallel first, confirmed failing. Then T021/T022 (core logic) implement sequentially. Translation bundles (T023–T028) can be created in parallel (independent files). Finally T029 integrates everything.

---

## Implementation Strategy

### MVP Scope (Recommended first delivery)

**Phase 1 + Phase 2 + Phase 3 (US1)** = Minimum deployable app

This delivers:
- A working SvelteKit app at `/form-scan/[country_code]`
- EU-27 country validation
- Error screen for invalid codes
- Vercel deployment pipeline
- Can be demo'd with a QR code scan

### Incremental Delivery

1. **MVP**: Phases 1–3 → Deployable route with country validation
2. **+i18n**: Phase 4 → All text auto-detected in correct language
3. **+Manual**: Phase 5 → Shopper can override language
4. **+Design**: Phase 6 → Full welcome screen with Figma-matching design
5. **+Polish**: Phase 7 → Accessibility verified, build green, quickstart passes
