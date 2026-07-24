---

description: "Task list for Instructions Screen Fixes & Polish"
---

# Tasks: Instructions Screen Fixes & Polish

**Input**: Design documents from `/specs/013-instructions-screen-fixes/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/](./contracts/), [quickstart.md](./quickstart.md)

**Tests**: Included — the project constitution mandates strict TDD (write failing test first); plan.md's Constitution Check documents one exception (Playwright visual baselines have no prior image to fail against, so US6's failing-first test is its functional assertions).

**Organization**: Tasks are grouped by user story (US1–US6) per spec.md's six independently-testable stories, in priority order (P1, P1, P2, P2, P2, P3).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US6)
- Paths are relative to `packages/triage-web/` unless stated otherwise

## Path Conventions

Existing SvelteKit package `packages/triage-web/` (no new package, no backend/API changes). New code lives under `src/lib/components/` (new `PlaceholderBox.svelte`, `DotLottieBlock.svelte`) and `src/lib/content/` (new `sanitizeHtml.ts`); new tests under existing `tests/unit/`, `tests/component/`, and a brand-new `tests/e2e/` (Playwright).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add the new dependencies and Playwright scaffolding shared across stories.

- [X] T001 Add `@lottiefiles/dotlottie-web` (correct npm package name — `@dotlottie/dotlottie-web` does not exist), `sanitize-html` to `packages/triage-web/package.json` dependencies and `@playwright/test`, `@types/node@^20.0.0`, `@types/sanitize-html` to devDependencies; run `pnpm install` at repo root
- [X] T002 [P] Create `packages/triage-web/playwright.config.ts` with two projects (`mobile` 375×812, `desktop` 1440×900) and `webServer` running `vite preview` against a production build, per contracts/playwright-coverage.md
- [X] T003 [P] Add a `"test:e2e": "playwright test"` script to `packages/triage-web/package.json` and add `test-results/`, `playwright-report/` to `.gitignore`
- [X] T004 Run `pnpm exec playwright install --with-deps chromium` (one-time Playwright browser binary install for this environment)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Per spec.md, all six user stories are independently testable slices with no shared blocking prerequisites beyond Phase 1 Setup.

**Checkpoint**: No foundational tasks required — proceed directly to any user story after Phase 1.

---

## Phase 3: User Story 1 - Instructions Screen Matches Approved Design (Priority: P1) 🎯 MVP

**Goal**: Instructions screen layout, spacing, typography, and a new "Start Again" action match the approved Figma design (node `18587:13609`) at both mobile and desktop viewports.

**Independent Test**: Open the Instructions screen at mobile and desktop breakpoints, visually compare to the design, and confirm "Start Again" is visible, correctly styled, and resets the flow when activated.

### Tests for User Story 1 ⚠️

> Write these tests FIRST; ensure they FAIL before implementation.

- [X] T005 [P] [US1] Extend `tests/component/InstructionsScreen.test.ts` with a failing assertion that a "Start Again" button is rendered, and that activating it calls `resetFlowState()` and navigates to `/form-scan`

### Implementation for User Story 1

- [X] T006 [US1] Figma MCP gate: fetch and confirm the target frame for node `18587:13609` (Instructions layout + "Start Again" placement/styling) before writing any CSS, per constitution UI Rules
- [X] T007 [US1] Update `src/lib/components/InstructionsScreen.svelte`: apply confirmed spacing/typography/layout for the mobile viewport and add the new desktop breakpoint layout (no separate tablet treatment, per FR-001)
- [X] T008 [US1] Add the "Start Again" button to `src/lib/components/InstructionsScreen.svelte`, styled per the confirmed Figma frame, wired to call `resetFlowState()` (from `src/lib/stores/flowStore.ts`) then `goto('/form-scan')`
- [X] T009 [US1] Introduce the Instructions screen's first desktop breakpoint in `src/app.css` (or component-scoped styles), sourced from the confirmed Figma frame's max-width/spacing tokens

**Checkpoint**: Instructions screen layout/Start Again is independently functional and testable.

---

## Phase 4: User Story 2 - Rich Text CMS Content Renders Correctly (Priority: P1)

**Goal**: CMS-authored `<strong>`/`<b>`/`<em>`/`<i>`/`<br>` markup renders as styled text; all other markup is stripped safely.

**Independent Test**: Publish CMS copy containing bold/italic/line-break markup and confirm it renders as styled text (not literal tags) on the Instructions screen.

### Tests for User Story 2 ⚠️

> Write these tests FIRST; ensure they FAIL before implementation.

- [X] T010 [P] [US2] Create failing test `tests/unit/sanitizeHtml.test.ts` covering the full allow-list contract (contracts/sanitization-allowlist.md): `<strong>`/`<b>`/`<em>`/`<i>`/`<br>` preserved with zero attributes; `<script>`/`<style>`/`<iframe>` and their contents removed entirely; other unknown tags stripped while surrounding plain text is preserved; idempotent on already-sanitized output
- [X] T011 [P] [US2] Extend `tests/unit/customsApprovalSteps.server.test.ts` with a failing assertion that `heading`/`description` are passed through `sanitizeHtml()` before being returned
- [X] T012 [P] [US2] Extend `tests/unit/routingOutcomeContent.server.test.ts` with a failing assertion that `heading`/`body` are passed through `sanitizeHtml()` before being returned
- [X] T013 [P] [US2] Extend `tests/component/InstructionsScreen.test.ts` with a failing assertion that CMS content containing `<strong>Departures area</strong>` renders as a real `<strong>` element (not literal tag characters)

### Implementation for User Story 2

- [X] T014 [US2] Create `src/lib/content/sanitizeHtml.ts`: `sanitize-html`-backed wrapper implementing the allow-list in contracts/sanitization-allowlist.md (tags: `strong`, `b`, `em`, `i`, `br`; zero attributes on any tag)
- [X] T015 [US2] Call `sanitizeHtml()` on `heading`/`description` inside `mapStep` in `src/lib/content/customsApprovalSteps.server.ts`
- [X] T016 [US2] Call `sanitizeHtml()` on `heading`/`body` inside `mapEntry` in `src/lib/content/routingOutcomeContent.server.ts`
- [X] T017 [US2] Update `src/lib/components/InstructionsScreen.svelte` render sites for heading/body from `{...}` to `{@html ...}` (content already sanitized upstream)
- [X] T018 [US2] Update `src/lib/components/CustomsApprovalCarousel.svelte` render sites for heading/description from `{...}` to `{@html ...}` (content already sanitized upstream)

**Checkpoint**: Sanitized rich text is independently functional and testable.

---

## Phase 5: User Story 3 - Images Display Consistently Across Devices (Priority: P2)

**Goal**: Customs-approval step illustrations and reference images fill available width edge-to-edge on mobile and are contained/centered at a defined max size on desktop (Figma node `18587:13776`).

**Independent Test**: View a step with an image at a narrow mobile viewport and a wide desktop viewport and confirm it is contained in the overlay/frame at the correct size in both cases.

### Tests for User Story 3 ⚠️

> Write these tests FIRST; ensure they FAIL before implementation.

- [X] T019 [P] [US3] Create `tests/component/CustomsApprovalCarousel.test.ts` (new file) with a failing assertion that step/reference images render inside a bounded overlay element carrying the mobile full-width/height and desktop max-size styling hooks

### Implementation for User Story 3

- [X] T020 [US3] Figma MCP gate: fetch and confirm the target frame for node `18587:13776` (image overlay sizing, mobile edge-to-edge + desktop max size) before writing any CSS, per constitution UI Rules
- [X] T021 [US3] Update `src/lib/components/CustomsApprovalCarousel.svelte`: wrap step and reference images in a bounded overlay (mobile: fills full viewport width/height edge-to-edge, aspect-ratio preserved; desktop: capped at the confirmed Figma max size, centered, undistorted)

**Checkpoint**: Image overlay sizing is independently functional and testable.

---

## Phase 6: User Story 4 - Animation Failures Don't Break Layout (Priority: P2)

**Goal**: A shared, design-system-token-styled placeholder box preserves layout (no CLS) when an animation or a plain reference/step image fails to load (FR-007/FR-007c).

**Independent Test**: Simulate an animation load failure (and, separately, an image load failure) and confirm a placeholder box of the expected size/style appears with no layout shift.

### Tests for User Story 4 ⚠️

> Write these tests FIRST; ensure they FAIL before implementation.

- [X] T022 [P] [US4] Create `tests/component/PlaceholderBox.test.ts` (new file) with failing assertions: renders at the given `width`/`height`, uses existing design-system neutral/surface tokens and corner-radius conventions (no new arbitrary values), accepts an optional accessible `label`
- [X] T023 [P] [US4] Extend `tests/component/LottieBlock.test.ts` with a failing assertion: on animation load failure, falls back to `fallbackSrc`; if that image also errors (or none configured), renders `PlaceholderBox` at the animation's intended dimensions with no layout shift
- [X] T024 [P] [US4] Extend `tests/component/CustomsApprovalCarousel.test.ts` with a failing assertion: a step/reference `<img>` load failure renders `PlaceholderBox` at that image's intended dimensions (FR-007c)

### Implementation for User Story 4

- [X] T025 [US4] Create `src/lib/components/PlaceholderBox.svelte`: fixed-size neutral/surface-token box with `width`/`height`/optional `label` props (data-model.md `PlaceholderBoxProps`)
- [X] T026 [US4] Update `src/lib/components/LottieBlock.svelte`: wire the full failure cascade — animation load failure → `fallbackSrc` image → that image's `on:error` → `PlaceholderBox` (terminal state)
- [X] T027 [US4] Update `src/lib/components/CustomsApprovalCarousel.svelte`: add `on:error` handlers to the step and reference `<img>` elements that swap to `PlaceholderBox` (FR-007c)

**Checkpoint**: Animation/image failure placeholder cascade is independently functional and testable.

---

## Phase 7: User Story 5 - Content Team Uses Compact .lottie Animation Files (Priority: P2)

**Goal**: `.lottie` animation files play back identically (autoplay, loop, fallback) to the existing Lottie-JSON format, with no regression to existing content.

**Independent Test**: Attach a `.lottie` file to a step's animation field and confirm it plays automatically and loops, including falling back to placeholder/fallback image if it fails to load; confirm existing `.json` steps are unaffected.

### Tests for User Story 5 ⚠️

> Write these tests FIRST; ensure they FAIL before implementation.

- [X] T028 [P] [US5] Create `tests/component/DotLottieBlock.test.ts` (new file) with failing assertions: plays a `.lottie` file via `@dotlottie/dotlottie-web` with autoplay+loop; on load failure (including malformed/multi-animation `.lottie`), falls back to `fallbackSrc` then `PlaceholderBox`, matching `LottieBlock`'s cascade/prop contract
- [X] T029 [P] [US5] Extend `tests/component/CustomsApprovalCarousel.test.ts` with a failing assertion: a step whose `animationPath` ends in `.lottie` renders via `DotLottieBlock`, and any other `animationPath` continues to render via `LottieBlock` unchanged

### Implementation for User Story 5

- [X] T030 [US5] Create `src/lib/components/DotLottieBlock.svelte`: `@dotlottie/dotlottie-web`-backed player with the same prop contract as `LottieBlock.svelte` (`animationPath`/`fallbackSrc`/`fallbackAlt`/`width`/`height`) and the same fallback-to-`PlaceholderBox` cascade; malformed or multi-animation `.lottie` files treated as a load failure
- [X] T031 [US5] Update `src/lib/components/CustomsApprovalCarousel.svelte`: dispatch to `DotLottieBlock` when `animationPath` ends in `.lottie`, otherwise `LottieBlock` (no content-schema change)

**Checkpoint**: `.lottie` playback is independently functional and testable; existing `.json` animations unaffected.

---

## Phase 8: User Story 6 - Automated Regression Coverage Across Screens (Priority: P3)

**Goal**: The project's first `@playwright/test` suite exercises every shopper-facing screen's primary interactions plus screenshot-based visual comparisons at mobile (375×812) and desktop (1440×900) viewports (contracts/playwright-coverage.md).

**Independent Test**: Run the test suite and confirm it exercises the primary flow across all shopper-facing screens and passes; deliberately reintroduce a known regression and confirm at least one test fails, clearly identifying the affected screen.

**Depends on**: User Stories 1–5 (this suite asserts against their finished behavior — Start Again, sanitized rich text, image overlays, placeholder cascade, `.lottie` playback); run this phase last.

### Implementation for User Story 6

> These new Playwright spec files are themselves the story's test-first deliverable (plan.md's documented TDD exception — no prior visual baseline exists to fail against; functional assertions within each spec are written and confirmed failing before implementation, per constitution).

- [X] T032 [P] [US6] Create `tests/e2e/welcome.spec.ts`: functional assertions (Welcome screen renders; `LanguageSheet` lists all supported languages; selecting a language updates `document.documentElement.lang`/`dir` and persists across reload) + `toHaveScreenshot()` at both viewports
- [X] T033 [P] [US6] Create `tests/e2e/country-of-purchase.spec.ts`: functional assertions (country selection persists to `flowStore`; invalid/non-EU-27 codes rejected) + `toHaveScreenshot()` at both viewports
- [X] T034 [P] [US6] Create `tests/e2e/trip-details.spec.ts`: functional assertions (departure location dropdown populated from static fallback content; date input accepts a valid date; submitting navigates to Instructions) + `toHaveScreenshot()` at both viewports
- [X] T035 [US6] Create `tests/e2e/instructions.spec.ts`: functional assertions (sanitized bold text renders as a real `<strong>` element; carousel Next/Previous cycles steps; "Start Again" clears `flowStore`/`sessionStorage` and navigates to `/form-scan`; a simulated animation-load failure renders `PlaceholderBox` at the correct dimensions with no layout shift; a step/reference image's rendered bounding box does not exceed its overlay container at either viewport, per FR-011) + `toHaveScreenshot()` for the default step and for the forced-failure state, at both viewports
- [X] T036 [US6] Run `./node_modules/.bin/playwright test --update-snapshots` to generate baseline screenshots and commit the resulting `tests/e2e/*-snapshots/` directories

**Checkpoint**: Full Playwright suite (functional + visual) passes across all six stories.

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Resolve the four previously identified build warnings (FR-008/FR-009/FR-010, SC-004) and run the full regression sweep. Not tied to a specific user story.

- [X] T037 [P] Fix the two a11y warnings on `src/lib/components/LanguageSheet.svelte`'s `<dialog>` click handler: add a targeted `<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->` comment with an inline rationale comment (native `<dialog>` is already keyboard-operable via `showModal()`'s focus trap + Escape) (FR-008)
- [X] T038 [P] Remove the unused `[dir='rtl'] .sheet-header` CSS selector from `src/lib/components/LanguageSheet.svelte` (FR-009)
- [X] T039 [P] Remove the unused `countryCode` export from `src/lib/components/InstructionsScreen.svelte` and its pass-through prop from `src/routes/form-scan/[country_code]/instructions/+page.svelte` (FR-009)
- [X] T040 Run `./node_modules/.bin/svelte-kit sync && ./node_modules/.bin/vite build` in `packages/triage-web` and confirm zero of the four previously identified warnings and zero TypeScript errors related to missing `node` type definitions (FR-010, SC-004)
- [X] T041 Run the full regression sweep per quickstart.md: `./node_modules/.bin/vitest run`, `./node_modules/.bin/playwright test`, `./node_modules/.bin/vite build` in `packages/triage-web` — confirm all pass

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Empty — no blocking prerequisites beyond Setup
- **User Stories (Phase 3–8)**: All depend on Phase 1 Setup only, EXCEPT **US6 (Phase 8)**, which depends on US1–US5 being implemented (its specs assert against their finished behavior) — implement US6 last
- **Polish (Phase 9)**: Independent of all user stories; can run at any point after Setup, but SC-004's zero-warnings check is easiest to verify last

### User Story Dependencies

- **US1 (P1)**, **US2 (P1)**, **US3 (P2)**, **US4 (P2)**, **US5 (P2)**: No dependencies on each other — independently testable per spec.md
- **US6 (P3)**: Depends on US1–US5 (asserts against their finished behavior)

### Cross-Story File Collisions (sequence if working in parallel)

- `src/lib/components/InstructionsScreen.svelte`: touched by US1 (T007/T008), US2 (T017), Polish (T039) — sequence these three if worked by different people
- `src/lib/components/CustomsApprovalCarousel.svelte`: touched by US2 (T018), US3 (T021), US4 (T027), US5 (T031) — sequence these four if worked by different people
- `src/lib/components/LottieBlock.svelte`: touched by US4 (T026); read (unchanged behavior) by US5's dispatcher (T031)
- `tests/component/CustomsApprovalCarousel.test.ts`: created by US3 (T019), then extended by US4 (T024) and US5 (T029) — US3's T019 MUST land before T024/T029 run (or the file won't exist yet to extend); sequence accordingly if US3/US4/US5 are worked by different people in parallel

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- Story complete (Checkpoint) before its Playwright coverage (US6) is written against it

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel (T002, T003)
- US1, US2, US3, US4, US5 can be worked in parallel by different developers (mind the file collisions above)
- All tests marked [P] within a story can run in parallel
- US6's four spec files (T032–T034, plus T035 once dependencies land) can be written in parallel once their target story is complete
- Polish tasks T037–T039 can run in parallel (different concerns, mostly different files)

---

## Parallel Example: User Story 4

```bash
# Launch all tests for User Story 4 together:
Task: "Create tests/component/PlaceholderBox.test.ts with failing assertions for width/height/tokens/label"
Task: "Extend tests/component/LottieBlock.test.ts with failing fallback-cascade assertion"
Task: "Extend tests/component/CustomsApprovalCarousel.test.ts with failing image on:error assertion"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 3: User Story 1 (layout + Start Again)
3. **STOP and VALIDATE**: Test User Story 1 independently against Figma
4. Deploy/demo if ready

### Incremental Delivery

1. Setup → Foundation ready (Foundational phase is empty)
2. Add US1 (layout/Start Again) → validate → MVP
3. Add US2 (rich text sanitization) → validate
4. Add US3 (image overlay sizing) → validate
5. Add US4 (animation/image failure placeholder) → validate
6. Add US5 (`.lottie` support) → validate
7. Add US6 (Playwright regression suite, covers US1–US5) → validate
8. Phase 9 Polish (build warnings + full sweep) → final SC-004/SC-005 verification

### Parallel Team Strategy

With multiple developers, after Phase 1 Setup:

- Developer A: US1 (layout/Start Again)
- Developer B: US2 (rich text sanitization)
- Developer C: US3 (image overlay) → then US4 (placeholder) — both touch `CustomsApprovalCarousel.svelte`, keep sequential per-developer
- Developer D: US5 (`.lottie`) — after US4's `PlaceholderBox`/`LottieBlock` cascade lands
- Any developer: Phase 9 Polish tasks, once free
- US6 (Playwright suite) last, once US1–US5 are all merged

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Both Figma-MCP gates (T006 for node `18587:13609`, T020 for node `18587:13776`) MUST happen before any CSS is written for their respective stories, per constitution UI Rules
- Verify tests fail before implementing
- Commit after each task or logical group
