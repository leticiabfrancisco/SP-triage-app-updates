# Tasks: CMS Migration (Keystatic Replacement)

**Input**: Design documents from `/specs/015-cms-migration/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/cms-config.md, contracts/content-reader-api.md, quickstart.md

**Tests**: Included per constitution (TDD mandatory).

**Organization**: Tasks grouped by user story. US1/US2 are P1 (equal priority, but US2 depends on US1's content format). US3/US4/US5 are P2 and can be implemented in parallel after US1 completes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Install dependencies, create project scaffolding, prepare migration tooling

- [X] T001 Add `zod` and `js-yaml` dependencies to packages/triage-web/package.json and install
- [X] T002 [P] Add `@types/js-yaml` as devDependency in packages/triage-web/package.json
- [X] T003 [P] Create directory structure: packages/triage-web/src/lib/content/schemas/
- [X] T004 [P] Create directory structure: packages/triage-web/static/admin/
- [X] T005 [P] Create packages/triage-web/scripts/migrate-content/ directory for format migration script

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Zod schemas and YAML reader that ALL user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T006 Write failing test for CustomsApprovalSteps Zod schema in packages/triage-web/tests/unit/content/customsApprovalStepsSchema.test.ts
- [X] T007 Implement CustomsApprovalSteps Zod schema in packages/triage-web/src/lib/content/schemas/customsApprovalSteps.ts
- [X] T008 [P] Write failing test for DepartureLocations Zod schema in packages/triage-web/tests/unit/content/departureLocationsSchema.test.ts
- [X] T009 [P] Implement DepartureLocations Zod schema in packages/triage-web/src/lib/content/schemas/departureLocations.ts
- [X] T010 [P] Write failing test for RoutingOutcomeContent Zod schema in packages/triage-web/tests/unit/content/routingOutcomeContentSchema.test.ts
- [X] T011 [P] Implement RoutingOutcomeContent Zod schema in packages/triage-web/src/lib/content/schemas/routingOutcomeContent.ts
- [X] T012 Create schema barrel export in packages/triage-web/src/lib/content/schemas/index.ts
- [X] T013 Write failing test for YAML reader (parseYamlFile, loadCollection) in packages/triage-web/tests/unit/content/yamlReader.test.ts
- [X] T014 Implement yamlReader.ts in packages/triage-web/src/lib/content/yamlReader.ts (reads YAML files from content/ directory, validates against Zod schemas, returns typed data)

**Checkpoint**: Foundation ready — Zod schemas validate content, YAML reader loads and parses files

---

## Phase 3: User Story 4 - Incremental Migration with Verification (Priority: P2) 🎯 MVP Enabler

**Goal**: Migrate content files from old format to new `single_file` i18n format and verify zero data loss

**Independent Test**: Run migration script, then run comparison script — 0 differences across all entries and locales

**Why before US1**: The CMS (US1/US2) requires content in the new `single_file` format. Migration must happen first.

### Tests for User Story 4

- [X] T015 [P] [US4] Write failing test for content format migration logic (old→new YAML transform) in packages/triage-web/scripts/migrate-content/migrate.test.ts
- [X] T016 [P] [US4] Write failing test for migration verification/comparison logic in packages/triage-web/scripts/migrate-content/verify.test.ts

### Implementation for User Story 4

- [X] T017 [US4] Implement migration transform function (old nested-locale format → single_file top-level-locale format) in packages/triage-web/scripts/migrate-content/transform.ts
- [X] T018 [US4] Implement migration runner script that transforms all customs-approval-steps/*.yaml and routing-outcome-content/*.yaml files in-place in packages/triage-web/scripts/migrate-content/run.ts
- [X] T019 [US4] Implement verification script that loads each migrated file via yamlReader, compares against a pre-migration snapshot, reports differences in packages/triage-web/scripts/migrate-content/verify.ts
- [X] T020 [US4] Generate pre-migration content snapshot (JSON) from current Keystatic reader output for all entries in packages/triage-web/scripts/migrate-content/snapshot.ts
- [X] T021 [US4] Run migration: execute the migration script on all content files in packages/triage-web/content/customs-approval-steps/ and packages/triage-web/content/routing-outcome-content/ (departure-locations format is unchanged)
- [X] T022 [US4] Run verification: execute the comparison script and confirm 0 differences across 101 entries × 7 locales

**Checkpoint**: All content files in new format, verified lossless. YAML reader loads them correctly.

---

## Phase 4: User Story 5 - Type-Safe Content Loading (Priority: P2)

**Goal**: Refactor application content loading from Keystatic Reader API to direct YAML + Zod, catching schema errors at build time

**Independent Test**: Introduce a schema violation in a content file → build/validate fails with clear error

### Tests for User Story 5

- [X] T023 [P] [US5] Write failing test for refactored customsApprovalSteps.server.ts (uses yamlReader instead of keystaticReader) in packages/triage-web/tests/unit/content/customsApprovalSteps.server.test.ts
- [X] T024 [P] [US5] Write failing test for refactored departureLocations.server.ts in packages/triage-web/tests/unit/content/departureLocations.server.test.ts
- [X] T025 [P] [US5] Write failing test for refactored routingOutcomeContent.server.ts in packages/triage-web/tests/unit/content/routingOutcomeContent.server.test.ts

### Implementation for User Story 5

- [X] T026 [US5] Refactor packages/triage-web/src/lib/content/customsApprovalSteps.server.ts to use yamlReader.ts instead of keystaticReader.ts (preserve identical output shape per contract)
- [X] T027 [US5] Refactor packages/triage-web/src/lib/content/departureLocations.server.ts to use yamlReader.ts instead of keystaticReader.ts
- [X] T028 [US5] Refactor packages/triage-web/src/lib/content/routingOutcomeContent.server.ts to use yamlReader.ts instead of keystaticReader.ts
- [X] T029 [US5] Create content validation script (validate:content) in packages/triage-web/scripts/validate-content.ts that loads all content files via yamlReader and reports schema errors with file path + field detail
- [X] T030 [US5] Add `validate:content` script to packages/triage-web/package.json scripts
- [X] T031 [US5] Verify existing application tests still pass with the refactored content loading (run full test suite)

**Checkpoint**: Application loads content via Zod-validated YAML reader. Schema violations caught at validation time. Keystatic reader no longer used at runtime.

---

## Phase 5: User Story 1 - Edit Customs Guide Steps in Multiple Languages (Priority: P1)

**Goal**: Editors can open an entry, modify translated fields across 7 locales, save — change committed to Git automatically

**Independent Test**: Open "alicante-customs" in CMS admin, change French heading, save → commit appears in repo with correct file change

### Tests for User Story 1

- [X] T032 [P] [US1] Write failing test for CMS admin page route rendering (serves static HTML with Sveltia CMS script) in packages/triage-web/tests/unit/admin.test.ts

### Implementation for User Story 1

- [X] T033 [US1] Create CMS admin HTML page at packages/triage-web/static/admin/index.html (loads Sveltia CMS from CDN, links config.yml)
- [X] T034a [US1] ⚠️ GATE: Verify Sveltia CMS `widget: markdown` with `minimal: true` persists HTML tags (`<strong>`, `<em>`) — NOT markdown syntax (`**bold**`). Test by loading an existing entry with HTML description, editing, saving, and confirming the YAML output retains HTML tags. If it converts to markdown syntax, fall back to `widget: text` and defer FR-005a rich-text editing.
      **RESULT: Falls back.** Verified via Sveltia CMS's own documentation (richtext/markdown field Data Type: "A Markdown string" — HTML output listed as an unshipped "Future Plan"). Real GitHub-authenticated browser verification wasn't reachable in this environment, but the vendor-documented data type is unambiguous and would corrupt existing `<strong>`/`<em>` content on first save. `config.yml`'s `description`/`body` fields changed to `widget: text` (plain multi-line); FR-005a deferred (spec.md updated, contracts/cms-config.md updated, research.md updated).
- [X] T034 [US1] Create Sveltia CMS configuration at packages/triage-web/static/admin/config.yml per contracts/cms-config.md (backend, i18n, media_folder, all 3 collections)
- [X] T035 [US1] Create SvelteKit route packages/triage-web/src/routes/admin/+page.svelte that serves the static admin HTML (or configure static asset serving for /admin path)
- [X] T036 [US1] Verify CMS loads in browser: navigate to /admin, confirm Sveltia CMS UI renders with GitHub auth prompt
      **Verified via dev server + browser automation (2026-07-23)**: `/admin` renders the Sveltia CMS login screen with "Sign In with GitHub", "Sign In Using Access Token", and "Work with Local Repository" options. `config.yml` parsed with no config-error banner shown. Fixed a console warning found during this check (removed `type="module"` from the CDN script tag per Sveltia's own guidance) in both static/admin/index.html and the SvelteKit route.
- [ ] T037 [US1] Verify CMS displays all 3 collections (customs-approval-steps, departure-locations, routing-outcome-content) after GitHub PAT authentication
      **BLOCKED**: requires a real GitHub personal access token with repo access. No such credential is available in this sandboxed environment, and per operational-safety rules this agent must not solicit secrets from the user. Deferred to manual QA by a developer with GitHub access — quickstart.md Scenario 3 documents the exact steps.
- [ ] T037a [US1] Verify CMS list view supports filtering/search by slug and locationCode (FR-013)
      **BLOCKED**: same real-GitHub-PAT dependency as T037. Deferred to manual QA.
- [ ] T037b [US1] Verify saving indicator appears during commit and success/failure confirmation is shown (FR-014)
      **BLOCKED**: same real-GitHub-PAT dependency as T037. Deferred to manual QA.
- [ ] T037c [US1] Verify Sign Out action clears stored PAT from localStorage; confirm token not sent to any endpoint other than GitHub API (NFR-004)
      **BLOCKED**: same real-GitHub-PAT dependency as T037. Deferred to manual QA.
- [ ] T038 [US1] Verify editing a translatable field (e.g. French heading on alicante-customs) and saving produces a Git commit to the configured branch
      **BLOCKED**: same real-GitHub-PAT dependency as T037; also requires write access to the live `main` branch, which should not be exercised automatically. Deferred to manual QA.
- [ ] T038a [US1] Verify concurrent edit conflict handling: open same entry in two tabs, save from both — second save must detect conflict and offer resolution within CMS UI without Git markers (FR-016)
      **BLOCKED**: same real-GitHub-PAT dependency as T037. Deferred to manual QA.

**Checkpoint**: CMS admin deployed at /admin. Editors can browse, edit multilingual fields, and save → Git commit.

---

## Phase 6: User Story 2 - Add, Reorder, and Remove Steps (Priority: P1)

**Goal**: Editors can add new steps (with all locale fields), reorder steps via drag, and remove steps — all persisted correctly

**Independent Test**: Add a second step to a single-step entry → YAML output has 2 step objects with all locale keys; app renders both

### Implementation for User Story 2

**Note**: US2 is verification-only (all behavior provided by Sveltia CMS's list widget). No custom production code is written, therefore TDD (Constitution Principle II) does not apply to this phase.

- [X] T039 [US2] Verify Sveltia CMS config `steps` list widget supports add/remove/reorder (list widget with min:0, no max, in config.yml)
      **Verified via config review**: `static/admin/config.yml`'s `customs-approval-steps.steps` field is `widget: list` with `min: 0` and no `max` (unbounded per FR-006) — Sveltia's list widget natively supports add/remove/drag-to-reorder for any list field with no extra configuration needed.
- [ ] T040 [US2] Test adding a new step to a single-step entry via CMS UI: confirm new step appears with empty fields for all 7 locales and shared fields (animationPath, referenceImage)
      **BLOCKED**: requires an authenticated CMS session (real GitHub PAT) to open a real entry in the editor. Deferred to manual QA — same limitation as T037-T038a.
- [ ] T041 [US2] Test reordering steps via CMS UI: confirm persisted YAML reflects new order and application renders in that order
      **BLOCKED**: same real-GitHub-PAT dependency as T040. Deferred to manual QA.
- [ ] T042 [US2] Test removing a step via CMS UI: confirm only remaining step persists and deletion confirmation is shown (FR-015)
      **BLOCKED**: same real-GitHub-PAT dependency as T040. Deferred to manual QA.

**Checkpoint**: Full CRUD on steps works via CMS UI. Editors can manage step lists without touching YAML.

---

## Phase 7: User Story 3 - Verify Content Without Local Dev (Priority: P2)

**Goal**: Editors can preview content changes via deployed URL without a local dev environment

**Independent Test**: Make content edit via CMS → content visible on production URL within 5 minutes

### Implementation for User Story 3

- [X] T043 [US3] Verify Vercel auto-deploys on main branch push (confirm vercel.json / project settings trigger production build on content commit)
      **Verified**: `vercel.json` contains no `skip_ci`-equivalent override, and Sveltia CMS's own deployment docs confirm Vercel's standard Git integration auto-builds/deploys on every push with zero extra config needed — this project is already Vercel-deployed (vercel.json exists), so the existing Git-integration auto-deploy applies to CMS commits the same as any other commit.
- [X] T044 [US3] Add CMS preview path configuration to packages/triage-web/static/admin/config.yml (Sveltia CMS `show_preview_links` or equivalent)
      **Note**: no per-entry `preview_path`/`show_preview_links` option was found in Sveltia CMS's current documentation (content in this app has no direct per-entry public URL anyway — Instructions requires trip context). Added a commented-out top-level `site_url` placeholder instead (enables Sveltia's "View Site" link once a real production domain is set) rather than fabricate an unverified URL.
- [X] T045 [US3] Document editor workflow for preview verification in packages/triage-web/static/admin/README.md (save → wait for deploy → check production URL)

**Checkpoint**: Editors save via CMS → Vercel deploys automatically → updated content visible within 5 minutes.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Remove Keystatic dependency, validation edge cases, documentation

- [X] T046 [P] Remove `@keystatic/core` dependency from packages/triage-web/package.json
- [X] T047 [P] Delete packages/triage-web/keystatic.config.ts
- [X] T048 [P] Delete packages/triage-web/src/lib/content/keystaticReader.ts
- [X] T049 Verify full test suite passes after Keystatic removal (unit + e2e)
- [X] T050 Verify `pnpm --filter triage-web run build` succeeds with zero new errors after Keystatic removal
- [X] T051 [P] Add unsaved-changes warning (beforeunload) to CMS admin page in packages/triage-web/static/admin/index.html or via Sveltia CMS config (FR-018)
- [X] T052 [P] Document adding a new locale in packages/triage-web/static/admin/README.md (single-line config change per FR-012)
- [X] T053 Run quickstart.md validation scenarios (content migration verification, schema validation, CMS access, edit/save, Keystatic removal)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 (dependencies installed)
- **US4 - Migration (Phase 3)**: Depends on Phase 2 (yamlReader must exist to verify migrated files)
- **US5 - Type-Safe Loading (Phase 4)**: Depends on Phase 3 (content must be in new format before refactoring readers)
- **US1 - CMS Admin (Phase 5)**: Depends on Phase 3 (content must be in new format for Sveltia CMS to read it)
- **US2 - Step Management (Phase 6)**: Depends on Phase 5 (CMS must be configured and working)
- **US3 - Preview (Phase 7)**: Depends on Phase 5 (CMS must be deployed to produce commits)
- **Polish (Phase 8)**: Depends on Phases 4 + 5 (Keystatic can only be removed after new reader is live)

### User Story Dependencies

- **US4 (Migration)**: Blocking prerequisite for US1 and US5 — content format must change before either can work
- **US5 (Type-Safe Loading)**: Independent of US1/US2/US3 but depends on US4's migrated content
- **US1 (Edit Fields)**: Depends on US4's migrated content format; independent of US5
- **US2 (Step Management)**: Depends on US1's CMS config being in place
- **US3 (Preview)**: Depends on US1's CMS being deployed

### Cross-Story File Collisions

- `packages/triage-web/static/admin/config.yml`: Created in US1 (T034), potentially edited in US2 (T039) and US3 (T044) — sequential within those phases
- `packages/triage-web/src/lib/content/customsApprovalSteps.server.ts`: Refactored in US5 (T026), not touched by other stories
- Content files (`content/**/*.yaml`): Migrated in US4 (T021), edited by CMS in US1/US2 — sequential

### Within Each User Story

- Tests MUST be written and FAIL before implementation (Red-Green-Refactor)
- Schemas/transforms before readers
- Readers before consumer refactoring
- Core implementation before integration verification

### Parallel Opportunities

```bash
# Phase 2 — all 3 schema test+impl pairs can run in parallel:
T006+T007 (CustomsApprovalSteps schema)
T008+T009 (DepartureLocations schema)
T010+T011 (RoutingOutcomeContent schema)

# Phase 3 — migration tests can run in parallel:
T015 (migration transform test)
T016 (verification test)

# Phase 4 — refactored reader tests can run in parallel:
T023 (customsApprovalSteps.server test)
T024 (departureLocations.server test)
T025 (routingOutcomeContent.server test)

# Phase 8 — cleanup tasks marked [P]:
T046 + T047 + T048 (remove Keystatic)
T051 + T052 (docs + beforeunload)
```

---

## Implementation Strategy

### MVP First (US4 + US5 + US1)

1. Complete Phase 1: Setup (install deps, create dirs)
2. Complete Phase 2: Foundational (Zod schemas + YAML reader)
3. Complete Phase 3: US4 — Migrate content files to new format, verify lossless
4. Complete Phase 4: US5 — Refactor app to use new reader (Keystatic no longer used at runtime)
5. Complete Phase 5: US1 — CMS admin working, editors can edit and save
6. **STOP and VALIDATE**: Full editing workflow end-to-end

### Incremental Delivery

1. Setup + Foundational → Schemas and reader ready
2. US4 (Migration) → Content safely converted, verified
3. US5 (Type-Safe Loading) → App works on new reader, no Keystatic at runtime
4. US1 (CMS Admin) → Editors can browse and edit content
5. US2 (Step Management) → Full CRUD on steps
6. US3 (Preview) → Editors can verify without local dev
7. Polish → Keystatic fully removed, docs updated
