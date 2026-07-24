---

description: "Task list for Session Token Exchange (Token-Expiry Mid-Flow Fix)"
---

# Tasks: Session Token Exchange (Token-Expiry Mid-Flow Fix)

**Input**: Design documents from `/specs/009-session-token-exchange/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/session-exchange.json](contracts/session-exchange.json), [quickstart.md](quickstart.md)

**Tests**: Included — the feature's Test Plan (plan.md) and Constitution Principle II (strict TDD) require tests to be written first and to fail before implementation.

**Organization**: Tasks are grouped by user story (P1, P2, P3 from spec.md) to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Paths are exact, per plan.md's Project Structure section

## Path Conventions

Web application monorepo: `packages/api/src/`, `packages/api/tests/`, `packages/frontend/src/`, `packages/frontend/tests/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Environment/config groundwork shared by all stories — no source code yet

- [X] T001 Add `SESSION_EXTEND_SECONDS=7200` (with explanatory comment) to `packages/api/.env.example`, per [quickstart.md](quickstart.md)

**Checkpoint**: No new dependencies or scaffolding needed beyond this — proceed to Foundational phase

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared schema and classification logic that every user story's tests and implementation depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 [P] Create request/response schema `packages/api/src/schemas/session-exchange.schema.ts` (Typebox: `{ token: string, minLength: 1 }` body; matches [contracts/session-exchange.json](contracts/session-exchange.json))
- [X] T003 [P] Verify/extend shared JWT error classification (expired vs. invalid) is exported/reusable from `packages/api/src/services/jwt.service.ts` (wrapping `jwt.TokenExpiredError` vs. other errors), per research.md Decision 3 — add a small exported helper only if not already present; do not duplicate `jsonwebtoken` calls elsewhere

**Checkpoint**: Foundation ready — schema and classification primitives exist; user story implementation can now begin

---

## Phase 3: User Story 1 - Shopper pauses on language selection without losing their session (Priority: P1) 🎯 MVP

**Goal**: A one-time server-to-server exchange re-signs the shopper's token with an extend-only `exp`, invoked once from root `+page.server.ts`, so pauses before/after language selection no longer bounce the shopper to the error page.

**Independent Test**: Generate a kiosk QR session, wait past the QR's ~20s rotation window before selecting a language (and again after selecting a language, before completing verification), and confirm the shopper reaches and completes the verification flow instead of being redirected to `/error`.

### Tests for User Story 1 ⚠️

> Write these tests FIRST; ensure they FAIL (file/endpoint does not exist yet) before implementation

- [X] T004 [P] [US1] Unit test in `packages/api/tests/unit/session.service.test.ts`: extends `exp` to `now + SESSION_EXTEND_SECONDS` for a kiosk-like token whose original `exp` is soon; reads `SESSION_EXTEND_SECONDS` from `process.env`, defaulting to `7200` when unset
- [X] T005 [P] [US1] Unit test in `packages/api/tests/unit/session.service.test.ts`: preserves all other payload fields verbatim (`process`, `ref`, `airport`/`location`/`kiosk_id`/`qr_instance_id`)
- [X] T006 [P] [US1] Integration test in `packages/api/tests/integration/session-exchange.test.ts`: `200` + reissued token for a valid, non-expired `kiosk-verification` token; decoded token has same `ref`/`airport`/`location`/`kiosk_id`/`qr_instance_id`, and `exp >= now + SESSION_EXTEND_SECONDS - 1`
- [X] T007 [P] [US1] Integration test in `packages/api/tests/integration/session-exchange.test.ts`: `400` when `token` is missing from the body
- [X] T008 [P] [US1] Unit test in `packages/frontend/tests/unit/session-exchange.test.ts`: returns the extended token from a `200` response
- [X] T009 [P] [US1] Integration test in `packages/frontend/tests/integration/root-route.test.ts`: `GET /?t={valid_kiosk_token}` → `data.token` returned from `load` is the *extended* token (mocked `fetch` returns a distinct reissued token), not the original raw param
- [X] T010 [P] [US1] Integration test in `packages/frontend/tests/integration/root-route.test.ts`: exchange is invoked exactly once per `load` call (no duplicate calls per navigation)
- [X] T010a [P] [US1] Integration test in `packages/frontend/tests/integration/root-route.test.ts` (or a new `process-route.test.ts`): after root `load` returns an extended token (`exp = now + SESSION_EXTEND_SECONDS`), simulate a subsequent request to `/[lang]/[process]?t={extended_token}` at a time past the *original* short-lived `exp` but within the extended window, and confirm `+layout.server.ts` validation succeeds (no redirect to `/error`) — covers Acceptance Scenario 2 (pause after language selection, before completing verification)

### Implementation for User Story 1

- [X] T011 [US1] Implement `session.service.ts` in `packages/api/src/services/session.service.ts`: `exchangeToken(token: string)` — calls `verifyToken`, computes `newExp = Math.max(payload.exp, now + SESSION_EXTEND_SECONDS)` (reading `SESSION_EXTEND_SECONDS` via `Number(process.env.SESSION_EXTEND_SECONDS ?? 7200)`), re-signs via `signToken` preserving all other claims, returns `{ token }`; throws/returns classified `expired`/`invalid` outcome on verification failure (depends on T002, T003)
- [X] T012 [US1] Implement route `packages/api/src/routes/session/exchange.ts`: `POST /api/session/exchange` — `requireApiKey` preHandler, `config: { rateLimit: { max: 300, timeWindow: '1 minute' } }`, validates body against `session-exchange.schema.ts`, calls `session.service.ts`, maps outcomes to `200 { token }` / `401 { error: 'expired' }` / `401 { error: 'invalid' }` / `400` (depends on T011)
- [X] T013 [US1] Register `sessionExchangeRoute` in `packages/api/src/server.ts` (depends on T012)
- [X] T014 [US1] Implement `packages/frontend/src/lib/server/session-exchange.ts`: `exchangeSession(token: string): Promise<string>` — reads `API_BASE_URL`/`INTERNAL_API_KEY` via `$env/dynamic/private`, races `fetch` against a reject-based 500ms timeout (reusing the existing `Promise.race` pattern per research.md Decision 5), returns extended token on `200`, otherwise resolves to the *original* token; never throws
- [X] T015 [US1] Modify `packages/frontend/src/routes/+page.server.ts` to call `exchangeSession` once per load for all processes and use its returned token as `data.token` (depends on T014)

**Checkpoint**: User Story 1 fully functional — kiosk shoppers no longer lose sessions to short QR rotation windows; all US1 tests pass

---

## Phase 4: User Story 2 - Session extension applies consistently across all entry processes (Priority: P2)

**Goal**: Confirm and lock in that the extend-only exchange applies uniformly to `form-scan` (and any future process type) with zero shortening or behavioral change to today's flow.

**Independent Test**: Generate a form-scan link with a far-future expiry, complete the exchange step, and confirm the resulting session expiry is unchanged (not shortened) and the flow behaves identically to today.

### Tests for User Story 2 ⚠️

- [X] T016 [P] [US2] Unit test in `packages/api/tests/unit/session.service.test.ts`: leaves `exp` unchanged for a form-scan-like token whose original `exp` already exceeds `now + SESSION_EXTEND_SECONDS` — never shortens
- [X] T017 [P] [US2] Integration test in `packages/api/tests/integration/session-exchange.test.ts`: `200` + unchanged `exp` for a valid `form-scan` token with a far-future expiry
- [X] T018 [P] [US2] Integration test in `packages/frontend/tests/integration/root-route.test.ts`: `GET /?t={valid_form_scan_token}` → exchange is invoked for form-scan too (not just kiosk-verification), confirming FR-003/uniform application
- [X] T019 [P] [US2] Integration test in `packages/frontend/tests/integration/root-route.test.ts`: when the mocked exchange call fails/times out, `data.token` falls back to the original raw token and the existing redirect/process behaviour is unaffected

### Implementation for User Story 2

- [X] T020 [US2] Verify `session.service.ts`'s `Math.max` extend-only computation (T011) requires no process-type branching; add a code comment referencing research.md Decision 2 if not already present (depends on T011)
- [X] T021 [US2] Verify `+page.server.ts` (T015) invokes `exchangeSession` uniformly regardless of decoded `process` value, with no kiosk-only conditional (depends on T015)

**Checkpoint**: User Stories 1 AND 2 both work independently; form-scan behavior is provably unchanged

---

## Phase 5: User Story 3 - Support can distinguish expired vs. invalid sessions from logs (Priority: P3)

**Goal**: Every rejection at both the exchange step and the final validation step (`+layout.server.ts`) produces a structured log entry distinguishing "expired" from "invalid/tampered".

**Independent Test**: Trigger an expired-token case and a tampered/invalid-token case separately, and confirm the two cases produce distinguishable log entries at both the session-extension step and the final validation step.

### Tests for User Story 3 ⚠️

- [X] T022 [P] [US3] Unit test in `packages/api/tests/unit/session.service.test.ts`: classifies an expired-but-validly-signed token as `{ error: 'expired' }`
- [X] T023 [P] [US3] Unit test in `packages/api/tests/unit/session.service.test.ts`: classifies a tampered/malformed token as `{ error: 'invalid' }`
- [X] T024 [P] [US3] Integration test in `packages/api/tests/integration/session-exchange.test.ts`: `401 { error: 'expired' }` for an expired token
- [X] T025 [P] [US3] Integration test in `packages/api/tests/integration/session-exchange.test.ts`: `401 { error: 'invalid' }` for a tampered token
- [X] T026 [P] [US3] Integration test in `packages/api/tests/integration/session-exchange.test.ts`: `401 { error: 'Unauthorized' }` when `x-api-key` header is missing or wrong
- [X] T027 [P] [US3] Integration test in `packages/api/tests/integration/session-exchange.test.ts`: `429` when the rate limit is exceeded
- [X] T028 [P] [US3] Unit test in `packages/frontend/tests/unit/session-exchange.test.ts`: returns the original token and logs `outcome: 'skipped', reason: 'timeout'` when the call exceeds 500ms
- [X] T029 [P] [US3] Unit test in `packages/frontend/tests/unit/session-exchange.test.ts`: returns the original token and logs `outcome: 'skipped', reason: 'expired'` on a `401 { error: 'expired' }` response
- [X] T030 [P] [US3] Unit test in `packages/frontend/tests/unit/session-exchange.test.ts`: returns the original token and logs `outcome: 'skipped', reason: 'invalid'` on a `401 { error: 'invalid' }` response
- [X] T031 [P] [US3] Unit test in `packages/frontend/tests/unit/session-exchange.test.ts`: returns the original token and logs `outcome: 'skipped', reason: 'error'` when `fetch` rejects (network error) or the response is a non-JSON/unexpected shape; confirm the function never throws under any condition
- [X] T032 [P] [US3] Unit test in `packages/frontend/tests/unit/layoutServer.test.ts`: an expired-but-validly-signed token still redirects to `/error` and triggers a `console.warn` with `component: 'session-validation', reason: 'expired'`
- [X] T033 [P] [US3] Unit test in `packages/frontend/tests/unit/layoutServer.test.ts`: a tampered token still redirects to `/error` and triggers a `console.error` with `component: 'session-validation', reason: 'invalid'`

### Implementation for User Story 3

- [X] T034 [US3] Add structured logging to `session.service.ts` / `routes/session/exchange.ts` for `{ component: 'session-exchange', outcome: 'rejected', reason: 'expired' | 'invalid' }` (depends on T011, T012)
- [X] T035 [US3] Add structured logging to `session-exchange.ts` (frontend) for `{ component: 'session-exchange', outcome: 'extended' }` and `{ component: 'session-exchange', outcome: 'skipped', reason: 'expired' | 'invalid' | 'timeout' | 'error' }` per data-model.md's outcome table (depends on T014)
- [X] T036 [US3] Modify `packages/frontend/src/routes/+layout.server.ts`'s existing final-validation catch block to classify `TokenExpiredError` vs. other errors and emit `{ component: 'session-validation', outcome: 'rejected', reason: 'expired' | 'invalid' }` via `console.warn`/`console.error` respectively, before the existing `redirect(302, '/error')` (unchanged redirect behavior)

**Checkpoint**: All user stories independently functional; 100% of exchange and final-validation rejections are distinctly logged per SC-004

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Final validation across all stories

- [X] T037 Run `pnpm --filter api test` and `pnpm --filter frontend test`; confirm all new/extended tests pass with no skipped tests (plan.md Checkpoint)
- [X] T038 Run quickstart.md validation end-to-end (steps 1–7): reproduce the pause bug, verify form-scan unaffected, verify fail-open on API-down, verify expired-vs-invalid log distinction
- [X] T039 Confirm all modified/new files remain within the 150-line constitution limit (`session.service.ts`, `routes/session/exchange.ts`, `schemas/session-exchange.schema.ts`, `lib/server/session-exchange.ts`, `+page.server.ts`, `+layout.server.ts`)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational completion. Delivers the MVP (root cause fix).
- **User Story 2 (Phase 4)**: Depends on Foundational completion; reuses US1's `session.service.ts` and `+page.server.ts` changes (T011, T015) as verification targets — practically sequenced after US1, though its own tests can be written in parallel with US1's.
- **User Story 3 (Phase 5)**: Depends on Foundational completion; adds logging on top of US1's exchange endpoint/helper (T011, T012, T014) and the pre-existing `+layout.server.ts` — practically sequenced after US1, though its own tests can be written in parallel with US1's.
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: No dependency on other stories — the MVP
- **User Story 2 (P2)**: Verifies behavior already implemented by US1's `session.service.ts`/`+page.server.ts`; no new production code paths, only tests + verification tasks
- **User Story 3 (P3)**: Adds logging to US1's exchange code and the pre-existing `+layout.server.ts`; independently testable via log assertions

### Within Each User Story

- Tests MUST be written and FAIL before implementation
- API service before API route before API server registration
- Frontend helper before frontend route usage
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel (only one task here)
- T002 and T003 (Foundational) can run in parallel
- All test tasks within a story marked [P] can run in parallel (different assertions, though several share the same test file — coordinate file edits)
- T011–T015 (US1 implementation) are mostly sequential (service → route → registration → frontend helper → frontend usage)

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Unit test: extend exp in packages/api/tests/unit/session.service.test.ts"
Task: "Unit test: preserve claims in packages/api/tests/unit/session.service.test.ts"
Task: "Integration test: 200 reissued token in packages/api/tests/integration/session-exchange.test.ts"
Task: "Integration test: 400 missing token in packages/api/tests/integration/session-exchange.test.ts"
Task: "Unit test: frontend returns extended token in packages/frontend/tests/unit/session-exchange.test.ts"
Task: "Integration test: root route uses extended token in packages/frontend/tests/integration/root-route.test.ts"
Task: "Integration test: exchange invoked once per load in packages/frontend/tests/integration/root-route.test.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Run quickstart.md steps 1–4 (reproduce and verify the pause bug is fixed)
5. Deploy/demo if ready — this alone fixes the reported shopper-facing bug

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP — fixes the bug)
3. Add User Story 2 → Test independently → Deploy/Demo (confirms form-scan/generalization safety)
4. Add User Story 3 → Test independently → Deploy/Demo (adds support diagnostics)
5. Each story adds value without breaking previous stories

---

## Notes

- [P] tasks = different files or independent assertions, no dependencies
- [Story] label maps task to specific user story for traceability
- Verify tests fail before implementing (Constitution Principle II)
- No new dependencies, no new persisted state, no new SvelteKit routes (Constitution Principle III)
- Commit after each task or logical group
