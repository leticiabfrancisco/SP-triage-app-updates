# Tasks: Scanbot Exit Error Handling

**Input**: Design documents from `specs/004-scanbot-exit-errors/`
**Prerequisites**: [plan.md](plan.md) ✅ | [spec.md](spec.md) ✅ | [research.md](research.md) ✅ | [data-model.md](data-model.md) ✅

**Tests**: Per the constitution (Principle II: Test-First), tests are **MANDATORY** and MUST be written before implementation. Tests MUST be confirmed failing before any implementation task begins.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths included in all descriptions

---

## Phase 1: Setup

**Purpose**: Confirm existing test baseline before any changes

- [X] T001 Verify existing frontend unit tests pass: run `pnpm --filter frontend test:run` from repo root and confirm no failures

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: i18n infrastructure needed by ScanInstructions.svelte (US1) before component can be created

**⚠️ CRITICAL**: US1 ScanInstructions component cannot be created until i18n keys exist (TypeScript `MessageKey` union enforces this)

### Tests for Phase 2 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

- [X] T002 [US1] Write failing assertions for all 4 `instructions.*` keys in `packages/frontend/tests/unit/messages.test.ts`: `instructions.tip1`, `instructions.tip2`, `instructions.tip3`, `instructions.start` exist for all 10 locales

### Implementation for Phase 2

- [X] T003 [US1] Add `instructions.tip1`, `instructions.tip2`, `instructions.tip3`, `instructions.start` to `MessageKey` union, `Messages` type, `en` translations, and all 10 locale entries in `packages/frontend/src/lib/i18n/messages.ts`

**Checkpoint**: `pnpm --filter frontend test:run` passes for messages.test.ts — i18n keys ready for ScanInstructions

---

## Phase 3: User Story 1 — User Reviews Instructions and Starts Scanning (Priority: P1) 🎯 MVP

**Goal**: Replace direct scanner launch with an instructions-first flow: page loads showing 3 tips + "Start scanning" button; cancel returns to instructions; footer links (Privacy Policy, T&Cs) visible in every state.

**Independent Test**:
- Page loads → instructions screen with 3 tips and "Start scanning" button in correct language; FormScanner NOT mounted
- Click "Start scanning" → FormScanner mounts (scanKey increments)
- From scanning, click cancel → instructions screen returns (not empty page)
- From any state → footer links (Privacy Policy, T&Cs) are always rendered

### Tests for User Story 1 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

> **MANDATORY**: Write all three test tasks below, run `pnpm --filter frontend test:run`, confirm failures, then begin implementation.

- [X] T004 [P] [US1] Write failing component tests for ScanInstructions in `packages/frontend/tests/unit/ScanInstructions.test.ts`: tips 1/2/3 render in chosen language; "Start scanning" button present; button click invokes `onStart` prop
- [X] T005 [P] [US1] Write failing state machine tests in `packages/frontend/tests/unit/page.test.ts`: initial state renders instructions (FormScanner not mounted); "Start scanning" mounts FormScanner; cancel event returns to instructions state; footer links for privacy and terms are present in instructions, error, and success states; clicking a footer anchor while in `instructions` state does not change `state` (FR-014c); `console.error` spy is clean after all error-state transitions (SC-010)
- [X] T017 [P] [US1] Write failing double-click protection test in `packages/frontend/tests/unit/page.test.ts`: "Start scanning" button has `disabled` attribute when `state !== 'instructions'`; rapid second call to the start handler does not increment `scanKey` a second time (FR-016)

### Implementation for User Story 1

- [X] T006 [US1] Create `packages/frontend/src/lib/components/ScanInstructions.svelte`: display `instructions.tip1`, `instructions.tip2`, `instructions.tip3` via `t(lang, key)` and a button labelled `t(lang, 'instructions.start')` that calls `onStart` prop on click (props: `lang: string`, `onStart: () => void`; target: ≤45 lines)
- [X] T007 [US1] Update `packages/frontend/src/routes/[lang]/[process]/+page.svelte`: change default `state` from `'scanning'` to `'instructions'`; add `let scanKey = 0`; wrap `<FormScanner>` in `{#key scanKey}`; add `'instructions'` branch to state `{#if}` rendering `<ScanInstructions>`; update `handleCancelled` to set `state = 'instructions'`; add persistent `<footer>` outside the state `{#if}` with Privacy Policy (`PUBLIC_PRIVACY_URL`) and T&Cs (`PUBLIC_TERMS_URL`) links using `target="_blank" rel="noopener noreferrer"`; read both URLs from `$env/dynamic/public` defaulting to `'#'`; pass `disabled={state !== 'instructions'}` prop to `<ScanInstructions>` and surface it as `disabled` attribute on the "Start scanning" button (add `export let disabled = false` prop to `ScanInstructions.svelte`) to prevent double-click before Svelte re-renders (FR-016)

**Checkpoint**: Page loads with instructions screen; "Start scanning" → scanner; cancel → instructions; footer always visible. US1 tests green.

---

## Phase 4: User Story 2 — Camera Not Available Errors (Priority: P1)

**Goal**: Verify all camera-related error types (permission denied, browser unsupported, no camera hardware) are caught, mapped to correct error types, and user sees actionable messages. Footer links accessible from error state.

**Independent Test**:
- Simulate `MediaPermissionError` → `permission` error type with retry button shown
- Simulate `UnsupportedMediaDevicesError` → `unsupported` error type, no retry button
- Simulate `MediaNotAvailableError` → `no-camera` error type, no retry button
- From error state, footer links (added in T007) render and are clickable

> **Note**: Camera error mapping (`permission`, `unsupported`, `no-camera`) was implemented in iteration 003. Tasks in this phase are verification only — no new production code changes required for camera errors.

### Tests for User Story 2 ⚠️ CONFIRM PASS AFTER US1

- [X] T008 [P] [US2] Confirm all existing camera-error test cases still pass after US1 changes in `packages/frontend/tests/unit/FormScanner.test.ts`: `MediaPermissionError` → `{ type: 'permission', recoverable: true }`; `UnsupportedMediaDevicesError` → `{ type: 'unsupported', recoverable: false }`; `MediaNotAvailableError` → `{ type: 'no-camera', recoverable: false }`
- [X] T009 [P] [US2] Confirm existing ScanError component tests pass for all camera error messages in `packages/frontend/tests/unit/ScanError.test.ts`: correct message rendered per type; retry button shown only when `recoverable: true`

### Implementation for User Story 2

- [X] T010 [US2] No production code changes required for US2 — camera error mapping complete in `packages/frontend/src/lib/components/FormScanner.svelte`; footer links satisfied by T007; verify by running `pnpm --filter frontend test:run`

**Checkpoint**: All camera error types caught; messages correct; retry shown for `permission`; footer accessible in error state. US2 verified complete.

---

## Phase 5: User Story 3 — Engine and License Initialization Errors (Priority: P2)

**Goal**: Patch the missing `LicenseError` SDK exception in `FormScanner.svelte` so it maps to `{ type: 'license', recoverable: false }` instead of silently falling through to recoverable `unknown`. Engine error (`engine-error`) already handled from 003.

> **FR-007 resolution**: The Scanbot RTU UI does not expose a runtime `onError` callback — all errors manifest as Promise rejections from `createDocumentScanner`. Mid-scan hardware loss and tab backgrounding are explicitly out of scope (spec.md Assumptions). FR-007 is satisfied by init-error catch coverage in T011/T012 and the existing engine-error baseline in T001.

**Independent Test**:
- Simulate `LicenseError` thrown from `createDocumentScanner` → `onError` called with `{ type: 'license', recoverable: false }`; no retry button shown
- `getSdk()` rejection (WASM failure) → `{ type: 'engine-error', recoverable: false }`; confirmed by existing test

### Tests for User Story 3 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

- [X] T011 [US3] Write failing test in `packages/frontend/tests/unit/FormScanner.test.ts`: when `createDocumentScanner` throws an error with `name === 'LicenseError'`, `onError` is called with `{ type: 'license', recoverable: false }` and `onCancelled` is NOT called

### Implementation for User Story 3

- [X] T012 [US3] Add `LicenseError` case to `mapSdkError` in `packages/frontend/src/lib/components/FormScanner.svelte`: insert `if (name === 'LicenseError') return { type: 'license', recoverable: false };` before the `unknown` fallback (file stays under 95 lines)

**Checkpoint**: All 5 Scanbot SDK exception types (MediaPermissionError, UnsupportedMediaDevicesError, MediaNotAvailableError, LicenseError, UnknownError) plus engine-error correctly caught and mapped. US3 tests green.

---

## Phase 6: User Story 4 — Upload Failure and Network Recovery (Priority: P2)

**Goal**: When image upload fails (network error or non-ok server response), cache the captured image in component state and provide a retry button that retries the upload without recapture. Scan-error retry continues to remount FormScanner via `scanKey++`.

**Independent Test**:
- Image captured → upload fails → error state with retry button
- Click retry → `doUpload()` called again with same `capturedImage` (no new `onCaptured` event)
- Retry succeeds → success state
- Cancel from instructions after upload failure → `capturedImage` cleared

### Tests for User Story 4 ⚠️ WRITE FIRST — MUST FAIL BEFORE IMPLEMENTATION

- [X] T013 [US4] Write failing tests in `packages/frontend/tests/unit/page.test.ts`: (a) upload failure shows error with retry; (b) retry on upload-error calls `fetch` again with cached image data without remounting FormScanner (scanKey unchanged); (c) retry on scan-error increments scanKey and sets state to scanning (no fetch call)

### Implementation for User Story 4

- [X] T014 [US4] Update `packages/frontend/src/routes/[lang]/[process]/+page.svelte`: add `let capturedImage = ''`; extract `async function doUpload()` containing the `fetch` call and state transitions (currently inline in `handleCapture`); update `handleCapture` to assign `capturedImage = imageData` then call `doUpload()`; update `handleRetry` to branch — if `errorType === 'upload'` call `doUpload()`, else increment `scanKey`, clear `errorType`/`errorRecoverable`, set `state = 'scanning'`; clear `capturedImage` in `handleCancelled` and in the scan-error branch of `handleRetry` (file target: ≤110 lines)

**Checkpoint**: Upload retry reuses cached image; scan-error retry remounts FormScanner; cancel clears cache. US4 tests green.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Full suite validation and manual acceptance verification

- [X] T015 [P] Run complete frontend unit test suite and confirm all tests pass: `pnpm --filter frontend test:run` — zero failures across FormScanner.test.ts, ScanInstructions.test.ts, ScanError.test.ts, messages.test.ts, page.test.ts
- [X] T016 Manually verify all 15 success criteria (SC-001 through SC-015) in browser against checklist in `specs/004-scanbot-exit-errors/quickstart.md`

---

## Dependencies

```
T001 (baseline)
  └─► T002 (messages test) ──► T003 (messages impl)
            │
            ├─► T004 (ScanInstructions test) ──► T006 (ScanInstructions impl) ──► T007 (+page US1)
            │
            ├─► T005 (page test US1) ────────────────────────────────────────────► T007 (+page US1)
            │
            └─► T017 (debounce test) ──────────────────────────────────────────► T007 (+page US1)

T007 (US1 complete)
  ├─► T008 (verify FormScanner camera tests)
  ├─► T009 (verify ScanError tests)
  ├─► T010 (US2 complete — no impl)
  └─► T013 (page test US4) ──► T014 (+page US4) ──► T015 (full suite)

T011 (FormScanner LicenseError test) ──► T012 (FormScanner impl US3) ──► T015

T015 ──► T016 (manual acceptance)
```

**Story completion order**: US1 → US2 (verification) → US3 (independent) → US4 → Polish

**US3 independence**: T011 and T012 only touch `FormScanner.svelte` — can be worked in parallel
with US4 (T013, T014) after T007 is complete.

---

## Parallel Execution Examples

### After T001 (baseline confirmed):
```
Developer A: T002 → T003 → T004 → T006 → T007
Developer B: (waits for T003 then) T005 → T007
```

### After T007 (US1 complete):
```
Developer A: T008 → T009 → T010 (US2 verification)
Developer B: T011 → T012 (US3 — FormScanner.svelte only)
```

### After T012 (US3 complete):
```
Developer A: T013 → T014 (US4)
Developer B: manual review of US1-US3 criteria
```

---

## Implementation Strategy

**MVP Scope** (deliver US1 first, independently testable):

1. Complete Phase 1 (T001) — confirm baseline
2. Complete Phase 2 (T002–T003) — i18n keys
3. Complete Phase 3 (T004–T007) — instructions screen, cancel → instructions, footer links

At this point US1 is fully functional. US2 camera errors are verified complete (existing code).

4. Complete Phase 5 (T011–T012) — LicenseError patch (small, independent)
5. Complete Phase 6 (T013–T014) — upload retry with image cache
6. Complete Phase 7 (T015–T016) — full validation

**Risk areas**:
- `+page.svelte` is modified in both T007 (US1) and T014 (US4) — plan these as sequential changes by one developer to avoid merge conflicts
- `FormScanner.test.ts` is modified in T011 (US3) — coordinate with T008 (US2 verification) if working in parallel; T011 adds a new test case, T008 just runs existing cases
