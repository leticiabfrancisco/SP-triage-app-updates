# Tasks: Tax Free Shopper â€” Process 1: Form Scan (Iteration 3 â€” RTU UI)

**Input**: Design documents from `specs/003-form-scan/`  
**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/scan-upload.json](contracts/scan-upload.json)

**Tests**: Per the constitution (Principle II: Test-First), tests are **MANDATORY** and MUST be written before implementation. Confirm each test FAILS before writing production code.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no blocking dependencies on in-progress tasks)
- **[Story]**: Which user story this task belongs to (US1â€“US7)
- Exact file paths are included in every task description

---

## Phase 1: Setup

**Purpose**: Add `vite-plugin-static-copy` and configure Vite to self-host the Scanbot WASM engine. The existing `scanbot-web-sdk` package remains (already installed). No new API dependencies are required.

- [X] T001 Install `vite-plugin-static-copy` in `packages/frontend` â€” run `pnpm --filter frontend add -D vite-plugin-static-copy`
- [X] T002 Modify `packages/frontend/vite.config.ts` â€” import `viteStaticCopy` and add target: `src: 'node_modules/scanbot-web-sdk/bundle/bin/document-scanner/*'`, `dest: 'wasm'`, `structured: false`
- [X] T003 Add `"postinstall": "node -e \"require('fs').cpSync('node_modules/scanbot-web-sdk/bundle/bin/document-scanner', 'static/wasm', {recursive:true})\""` to `packages/frontend/package.json` scripts; run `pnpm --filter frontend postinstall` to populate `static/wasm/`

**Checkpoint**: `pnpm --filter frontend dev` starts without error. `packages/frontend/static/wasm/` contains `.js` and `.wasm` files.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: RTU UI scanner singleton (`scanner.ts`), Planet palette (`palette.ts`), new `messages.ts` key set, and two cross-cutting API modifications (`upload.ts` ref mismatch â†’ 401, `+page.server.ts` `alreadyScanned` check). These block all user story phases.

**âš ï¸ CRITICAL**: No user story work can begin until this phase is complete.

### Tests â€” Write First and Confirm Failing

- [X] T004 Write failing unit tests for `scanner.ts` in `packages/frontend/tests/unit/scanner.test.ts` â€” assert: `getSdk()` throws when `browser` is `false`; `getSdk()` returns same instance on second call (singleton); `checkLicense()` returns `true` when mock `isValid()` is `true`; `checkLicense()` returns `false` when mock `isValid()` is `false`
- [X] T005 [P] Write failing unit tests for `messages.ts` in `packages/frontend/tests/unit/messages.test.ts` â€” assert: `t('en', 'success.title')` returns correct English string; `t('en', 'error.permission')` returns camera-permission message; `t('xx', 'success.title')` falls back to English; all 15 `MessageKey` values defined for English (`upload.loading`, `already_scanned.title`, `already_scanned.message`, `error.engine-error` included); no missing keys
- [X] T006 [P] Write failing unit tests for `palette.ts` in `packages/frontend/tests/unit/palette.test.ts` â€” assert: `applyPlanetPalette()` sets `sbColorPrimary` to `'#000000'`; sets `sbColorOnPrimary` to `'#FFFFFF'`; all 16 palette properties are set with no missing keys- [X] T030 [P] Write failing integration test for `upload.ts` ref mismatch — add to `packages/api/tests/integration/scan-upload.integration.test.ts`: assert `POST /api/scan/upload` where `body.ref` does not match the JWT `payload.ref` returns `401` *(must fail before T010)*
- [X] T031 [P] Write failing integration test for `+page.server.ts` alreadyScanned — add to `packages/frontend/tests/integration/process-route.test.ts`: assert that loading `/{lang}/form-scan?t={jwt}` when a `success` scan record already exists for the JWT `ref` returns page data containing `alreadyScanned: true` *(must fail before T011)*
### Implementation

- [X] T007 Rewrite `packages/frontend/src/lib/scanbot/scanner.ts` â€” export `getSdk(): Promise<ScanbotSDKType>` (dynamic import of `scanbot-web-sdk/ui` inside browser guard, singleton pattern, `enginePath: '/wasm/'`, license key from `import.meta.env.PUBLIC_SCANBOT_LICENSE_KEY ?? ''`); export `checkLicense(sdk): Promise<boolean>` calling `sdk.getLicenseInfo().isValid()`; file â‰¤ 50 lines
- [X] T008 [P] Rewrite `packages/frontend/src/lib/i18n/messages.ts` â€” export `MessageKey` union type (15 keys: `success.*` Ã—3, `error.*` Ã—8, `upload.loading`, `already_scanned.*` Ã—2); export `translations` with complete English strings; export `t(lang, key): string` with English fallback; placeholder entries for all 9 other languages with `// TODO: professional translation` comment; file â‰¤ 60 lines
- [X] T009 [P] Create `packages/frontend/src/lib/scanbot/palette.ts` â€” export `applyPlanetPalette(config: UIConfig.DocumentScanningFlow): void`; set all 16 `config.palette.*` properties per Planet brand specification; file â‰¤ 30 lines
- [X] T010 [P] Modify `packages/api/src/routes/scan/upload.ts` — change ref mismatch response from `reply.status(403)` to `reply.status(401)` to align with contract and spec (FR-028 / research §7) *(prerequisite: T030 must be confirmed failing first)*
- [X] T011 [P] Modify `packages/frontend/src/routes/[lang]/[process]/+page.server.ts` — after JWT validation, add `pool.query('SELECT id FROM scans WHERE ref = $1 AND outcome = $2 LIMIT 1', [payload.ref, 'success'])`; add `alreadyScanned: result.rows.length > 0` to the returned page data object; import `pool` from `$lib/server/db` — create `packages/frontend/src/lib/server/db.ts` exporting `export const pool = new Pool({ connectionString: process.env.DATABASE_URL })` (add `pg` and `@types/pg` to `packages/frontend` dev/runtime deps); DATABASE_URL must be present in the frontend `.env.local` *(prerequisite: T031 must be confirmed failing first)*

**Checkpoint**: All T004–T006, T030–T031 tests fail as expected. T007–T011 make them pass. `pnpm --filter frontend test` shows 3 new passing test files.

---

## Phase 3: US2 + US3 â€” Scanner Init, License, and A4 Viewfinder (Priority: P1) ðŸŽ¯ MVP

**Goal**: A shopper arriving at the scan page sees the RTU scanner UI launch automatically, with an A4 viewfinder, Planet brand palette, localised strings, and correct handling of license failure and engine load failure.

**Why combined**: US2 (initialisation + license) and US3 (viewfinder + auto-capture) both live entirely within `FormScanner.svelte` and `localization.ts` â€” they cannot be independently tested without the other.

**Independent Test**: Load the form scan page with a valid JWT. Verify: (a) the RTU UI overlay appears automatically without any tap, (b) an A4-proportioned white rectangle overlays the camera feed, (c) guidance strings appear in the selected language, (d) loading the page with an expired license key shows a friendly error message and no scanner.

### Tests â€” Write First and Confirm Failing âš ï¸

- [X] T012 Write failing unit tests for `FormScanner.svelte` in `packages/frontend/tests/unit/FormScanner.test.ts` â€” mock `vi.mock('$lib/scanbot/scanner')`; assert: dispatches `error` with `{ type: 'engine-error', recoverable: false }` when `getSdk()` throws; dispatches `error` with `{ type: 'license', recoverable: false }` when `checkLicense()` returns `false`; dispatches `captured` with base64 string when mock SDK returns valid result; dispatches `cancelled` when mock SDK returns `null`; does NOT dispatch `error` when result is `null` (dispatches `cancelled` instead); dispatches `error` with `{ type: 'permission', recoverable: true }` when SDK throws `MediaPermissionError`; dispatches `error` with `{ type: 'unsupported', recoverable: false }` when SDK throws `UnsupportedMediaDevicesError`; dispatches `error` with `{ type: 'no-camera', recoverable: false }` when SDK throws `MediaNotAvailableError`; dispatches `error` with `{ type: 'unknown', recoverable: true }` when `documentImage` is `null`
- [X] T013 [P] Write failing unit tests for `localization.ts` in `packages/frontend/tests/unit/localization.test.ts` — assert: `applyScannerLocalization(config, 'en')` sets correct English strings; `applyScannerLocalization(config, 'ar')` sets Arabic strings; unknown language falls back to English; all 10 languages have all 7 required string keys with no missing keys

### Implementation

- [X] T014 [P] [US2] [US3] Create `packages/frontend/src/lib/scanbot/localization.ts` — export `applyScannerLocalization(config: UIConfig.DocumentScanningFlow, lang: string): void`; define `scannerStrings` record for all 10 languages (`en`, `ar`, `zh-Hans`, `zh-Hant`, `ko`, `pt`, `es`, `hi`, `fr`, `ja`) with 7 RTU UI string keys each (`cameraTopBarTitle`, `cameraUserGuidanceNoDocumentFound`, `cameraUserGuidanceTooDark`, `cameraUserGuidanceTooSmall`, `cameraUserGuidanceTooBig`, `cameraUserGuidanceOkTooUnsharp`, `cameraUserGuidanceOkBadAngles`); `reviewScreenSubmitButtonTitle` is omitted — review screen is disabled (FR-004); non-English entries include `// TODO: professional translation` comment; file ≤ 130 lines
- [X] T015 [US2] [US3] Rewrite `packages/frontend/src/lib/components/FormScanner.svelte` â€” `onMount` with browser guard; separate try/catch for `getSdk()` (dispatch `engine-error` on failure, return); call `checkLicense()` (dispatch `license` error on failure, return); construct `DocumentScanningFlow` config with: `pagesScanLimit = 1`, `introduction.showAutomatically = false`, `review.enabled = false`, `viewFinder.visible = true`, A4 `AspectRatio({ height: 297, width: 210 })`, white stroke, `acknowledgementMode = 'NONE'`; call `applyPlanetPalette(config)` and `applyScannerLocalization(config, lang)`; call `ScanbotSDK.UI.createDocumentScanner(config)`; on null result dispatch `cancelled`; extract `page.documentImage`, null-check, call `.toBase64String('image/jpeg')`, dispatch `captured`; map SDK named errors to error types; no HTML template; file â‰¤ 130 lines

**Checkpoint**: US2 + US3 independently testable. `FormScanner.test.ts` and `localization.test.ts` pass.

---

## Phase 4: US1 â€” Successful Form Scan and Confirmation (Priority: P1) ðŸŽ¯ MVP

**Goal**: A shopper completes a scan, sees the upload overlay, sees the success confirmation, and cannot navigate back to the scan-ready state. Shoppers with a prior successful scan for the same reference see a "form already scanned" block instead of the scanner.

**Independent Test**: Load the scan page with a valid JWT (no prior scan record), complete a scan, verify success confirmation appears with portal link and correct language. Reload the page with the same JWT â€” verify "already scanned" message appears and the scanner does not launch.

### Tests â€” Write First and Confirm Failing âš ï¸

- [X] T016 Write failing unit tests for `ScanAlreadyScanned.svelte` in `packages/frontend/tests/unit/ScanAlreadyScanned.test.ts` — assert: renders `already_scanned.title` text for English; renders `already_scanned.message` text for English; no retry button is rendered. Also add to `packages/frontend/tests/unit/page.test.ts`: assert that `handleCapture` calls `history.replaceState` after upload succeeds (mock `fetch` to resolve 200) — this covers FR-024 back-nav prevention before T019 is implemented
- [X] T017 [P] Write failing integration test for `upload.ts` 401 — add to `packages/api/tests/integration/scan-upload.integration.test.ts`: assert `POST /api/scan/upload` where body `ref` does not match JWT `ref` returns `401` *(note: the `alreadyScanned: true` page-load test is in T031, which belongs in `packages/frontend/tests/integration/process-route.test.ts`)*

### Implementation

- [X] T018 [US1] Create `packages/frontend/src/lib/components/ScanAlreadyScanned.svelte` â€” import `t` from `$lib/i18n/messages`; accept `lang: string` prop; render `<div>` with localised `already_scanned.title` heading and `already_scanned.message` paragraph; no retry button; file â‰¤ 20 lines
- [X] T019 [US1] Rewrite `packages/frontend/src/routes/[lang]/[process]/+page.svelte` â€” import `FormScanner`, `ScanSuccess`, `ScanAlreadyScanned`, `ScanError`, `t`; `export let data` typed with `alreadyScanned: boolean`; state machine: `type State = 'scanning' | 'uploading' | 'success' | 'error'`; `handleCapture(e)`: set `uploading`, `fetch('/api/scan/upload', { method:'POST', headers:{Authorization:'Bearer '+data.token}, body:JSON.stringify({...}) })`; on success set `state='success'` then call `history.replaceState(null, '', window.location.href)`; on failure set `state='error'` with `errorType='upload'` and `errorRecoverable=true`; `handleCancelled()`: reset to `scanning`; `handleError(e)`: set error state from event detail; `handleRetry()`: reset to `scanning`; render `ScanAlreadyScanned` if `data.alreadyScanned`; render `FormScanner` + upload overlay when `scanning|uploading`; render `ScanSuccess` when `success`; render `ScanError` when `error`; file â‰¤ 80 lines

**Checkpoint**: US1 independently testable end-to-end. `ScanAlreadyScanned.test.ts` passes. Upload integration tests pass.

---

## Phase 5: US4 â€” Camera and Device Error Handling (Priority: P2)

**Goal**: Each of the 6 named scanner error types renders a distinct, friendly, localised message. Recoverable errors (permission, unknown, upload) show a retry button. Non-recoverable errors do not.

**Independent Test**: Load the scan page with camera permission denied â€” verify specific `error.permission` message and retry button appear. Load with expired license key â€” verify `error.license` message appears with no retry button.

### Tests â€” Write First and Confirm Failing âš ï¸

- [X] T020 Write failing unit tests for `ScanError.svelte` in `packages/frontend/tests/unit/ScanError.test.ts` â€” assert: renders correct error message for `permission` error type; renders retry button when `recoverable` is `true`; does NOT render retry button when `recoverable` is `false`; retry button calls `onRetry` when clicked; renders `error.engine-error` message for engine-error type (no retry)

### Implementation

- [X] T021 [US4] Create `packages/frontend/src/lib/components/ScanError.svelte` â€” import `t` from `$lib/i18n/messages`; accept `lang: string`, `errorType: string`, `recoverable: boolean`, `onRetry: (() => void) | undefined` props; render `error.title`, `error.{errorType}` message; conditionally render retry button only when `recoverable && onRetry`; file â‰¤ 30 lines

**Checkpoint**: US4 independently testable. `ScanError.test.ts` passes. All error types from `FormScanner.test.ts` map correctly to `ScanError` props.

---

## Phase 6: US5 + US6 â€” Cancel Recovery and Localisation Verification (Priority: P2)

**Goal**: Confirm that cancelled-scan recovery (US5) and localised text (US6) are fully covered by the tests from Phases 2â€“4.

**US5 coverage** (no new files â€” verified by existing tests):
- `FormScanner.test.ts` (T012): `dispatches 'cancelled' when mock SDK returns null` âœ“
- `+page.svelte` (T019): `handleCancelled()` resets `state` to `'scanning'` with no error shown âœ“

**US6 coverage** (no new files â€” verified by existing tests):
- `localization.test.ts` (T013): all 10 languages have all 8 RTU UI string keys âœ“
- `messages.test.ts` (T005): all 15 page-level message keys covered âœ“

- [X] T022 [P] [US5] [US6] Write failing unit tests for `ScanSuccess.svelte` in `packages/frontend/tests/unit/ScanSuccess.test.ts` â€” assert: renders `success.title` text in English; portal link `href` matches `portalUrl` prop; link is accessible (has `aria-label` or visible text); verify component exists and exports `lang` and `portalUrl` props
- [X] T023 [P] [US6] Run `pnpm --filter frontend test` â€” confirm `localization.test.ts` passes for all 10 languages; confirm `messages.test.ts` passes for all 15 keys; fix any missing translations or keys found

**Checkpoint**: US5 + US6 verified. No regression in FormScanner, localization, or messages tests.

---

## Phase 7: US7 â€” Scan Attempt Audit Record (Priority: P3)

**Goal**: Every scan attempt (success or failure) results in an audit record. Upload failure records a `failure` outcome. DB write failure on success does not block the shopper.

**Independent Test**: Trigger a successful scan â€” query the `scans` table and verify a row with `outcome: 'success'`, correct `ref`, `blob_url`, and `timestamp`. Trigger a failed upload â€” verify a row with `outcome: 'failure'` and `failure_reason: 'upload_error'`.

### Tests â€” Write First and Confirm Failing âš ï¸

- [X] T024 Add to `packages/api/tests/integration/scan-upload.integration.test.ts`: assert `POST /api/scan/upload` with a simulated blob-upload failure records `outcome: 'failure'` in `scans`; assert DB write failure after successful blob upload still returns `200` and logs the error

### Implementation

- [X] T025 [US7] Modify `packages/api/src/routes/scan/upload.ts` â€” add failure path: when blob upload throws, call `createScanRecord({ ref: payload.ref, process: 'form-scan', outcome: 'failure', failure_reason: 'upload_error' })` before returning `500`; wrap the `createScanRecord` call in its own try/catch and log if it also fails; file stays â‰¤ 70 lines

**Checkpoint**: US7 independently testable. Integration tests pass for both success and failure audit paths.

---

## Phase 8: Polish and Cross-Cutting Concerns

- [X] T026 [P] Add private-access comment to `packages/api/src/services/blob.service.ts` â€” add `// Container must be configured with private access â€” not public. Ops access via SAS tokens.` above `getBlockBlobClient` call
- [X] T027 [P] Verify file sizes: `packages/frontend/src/lib/scanbot/localization.ts`, `packages/frontend/src/lib/components/FormScanner.svelte`, and `packages/frontend/src/routes/[lang]/[process]/+page.svelte` must each be ≤ 150 lines — decompose if any file is over limit before merging
- [X] T028 Run full test suite: `pnpm --filter frontend test` and `pnpm --filter api test` â€” all tests pass with no skipped tests
- [X] T029 [P] Smoke test on device: load `/{lang}/form-scan?t={jwt}` on an iPhone â€” verify RTU UI launches automatically, A4 viewfinder is visible, Planet palette applied, guidance strings appear in selected language- [X] T032 [P] Delete dead file `packages/frontend/src/lib/components/ScanFailure.svelte` — replaced by `ScanError.svelte` (T021); also delete its test file if present (`ScanFailure.test.ts`). Confirm `ScanFailure` is not imported anywhere before deleting
- [X] T033 [P] Delete dead file `packages/frontend/src/lib/components/ScannerOverlay.svelte` — becomes unused after `FormScanner.svelte` is rewritten with no HTML template (T015); also delete its test file if present. Confirm `ScannerOverlay` is not imported anywhere before deleting
---

## Dependencies

```
Phase 1 (Setup)
  â””â”€â”€ Phase 2 (Foundational: scanner.ts, messages.ts, palette.ts, upload.ts, +page.server.ts)
        â”œâ”€â”€ Phase 3 (US2+US3: localization.ts, FormScanner.svelte)
        â”‚     â””â”€â”€ Phase 4 (US1: +page.svelte, ScanAlreadyScanned.svelte)
        â”‚           â”œâ”€â”€ Phase 5 (US4: ScanError.svelte)
        â”‚           â”œâ”€â”€ Phase 6 (US5+US6: verification only)
        â”‚           â””â”€â”€ Phase 7 (US7: upload.ts failure path)
        â””â”€â”€ Phase 8 (Polish: after all user stories complete)
```

## Parallel Execution Examples

**Within Phase 2**: T005 (messages tests) + T006 (palette tests) can run in parallel with T004 (scanner tests). T008 (messages impl) + T009 (palette impl) + T010 (upload.ts) + T011 (page.server.ts) can all run in parallel once T007 (scanner.ts) is complete.

**Within Phase 3**: T013 (localization tests) can run in parallel with T012 (FormScanner tests). T014 (localization impl) can run in parallel with T015 (FormScanner impl).

**Within Phase 4**: T017 (integration tests) can run in parallel with T016 (ScanAlreadyScanned tests).

## Implementation Strategy

**MVP scope** (deliver value after Phase 4): Phases 1â€“4 deliver a fully working scan â†’ success flow with duplicate scan protection and upload loading state. This covers all P1 user stories (US1, US2, US3).

**Increment 2** (Phases 5â€“6): Error handling (US4) and cancel recovery verification (US5). The scanner already dispatches error events from Phase 3 â€” this phase only adds the `ScanError` component to render them.

**Increment 3** (Phase 7): Audit records on failure (US7). The success path already records in Phase 4; this adds the failure path.

## Task Count Summary

| Phase | Tasks | User Stories |
|-------|-------|-------------|
| Phase 1 â€” Setup | 3 | â€” |
| Phase 2 â€” Foundational | 8 | â€” |
| Phase 3 â€” Scanner Init + Viewfinder | 4 | US2 + US3 (P1) |
| Phase 4 â€” Successful Scan | 4 | US1 (P1) |
| Phase 5 â€” Error Handling | 2 | US4 (P2) |
| Phase 6 â€” Cancel + Localisation | 2 | US5 + US6 (P2) |
| Phase 7 â€” Audit Records | 2 | US7 (P3) |
| Phase 8 â€” Polish | 6 | â€” |
| **Total** | **33** | |
