# Feature Specification: CMS Migration (Keystatic Replacement)

**Feature Branch**: `015-cms-migration`

**Created**: 2026-07-23

**Status**: Draft

**Input**: Migrate the content management layer of our multilingual Svelte web app away from Keystatic to a new git-based CMS that preserves flat-file, version-controlled content while giving editors a friendlier, more capable editing experience.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Edit a Customs Guide Step in Multiple Languages (Priority: P1)

As a product lead editing customs approval content, I want to open a guide entry, modify one or more translated fields (heading, description, reference image label) across any of the 7 supported locales, and save — with the change committed to Git automatically — so content stays versioned without me running Git commands.

**Why this priority**: This is the bread-and-butter editing workflow. If editors cannot comfortably update multilingual step content, the CMS provides no value.

**Independent Test**: Can be fully tested by opening an existing entry (e.g. "alicante-customs"), changing the French heading, saving, and confirming the commit appears in the repository with the correct file change.

**Acceptance Scenarios**:

1. **Given** an existing customs guide entry with 7 locale translations, **When** the editor updates the German description and saves, **Then** the corresponding content file in the repo reflects the change and a Git commit is created.
2. **Given** an entry with an Arabic translation, **When** the editor views or edits the Arabic field, **Then** the field renders with right-to-left text direction.
3. **Given** an entry with inline HTML in a description field (e.g. `<strong>`), **When** the editor modifies that field, **Then** inline formatting is preserved without escaping or corruption.

---

### User Story 2 - Add, Reorder, and Remove Steps (Priority: P1)

As a product lead, I want to add a new step to a customs guide, reorder steps within an entry, or remove a step — and have all 7 locale fields available on the new step — so I can keep guides accurate as airport layouts change.

**Why this priority**: Step management is equally critical to field editing; guides frequently gain or lose steps.

**Independent Test**: Can be tested by adding a second step to a single-step entry, confirming the YAML output has two step objects with all locale keys present, and verifying the app renders both steps.

**Acceptance Scenarios**:

1. **Given** an entry with one step, **When** the editor adds a new step, **Then** the new step appears with empty fields for all 7 locales and shared fields (animationPath, referenceImage).
2. **Given** an entry with two steps, **When** the editor drags/moves step 2 above step 1, **Then** the persisted file reflects the new order and the app renders them in that order.
3. **Given** an entry with two steps, **When** the editor removes one step, **Then** only the remaining step persists and renders.

---

### User Story 3 - Verify Content Without a Local Dev Environment (Priority: P2)

As a product lead, I want to preview or verify my content changes without cloning the repo and running the Svelte dev server locally, so I can make quick updates from any machine.

**Why this priority**: Reduces friction for fast edits and eliminates the need for a full local toolchain when only content is changing.

**Independent Test**: Can be tested by making a content edit via the CMS UI and confirming the rendered output is visible without running `pnpm dev` locally.

**Acceptance Scenarios**:

1. **Given** the editor has saved a content change, **When** they request a preview, **Then** they can see the updated content rendered as it would appear in the live app within 5 minutes of saving (via Vercel production deployment or equivalent).
2. **Given** a content change introduces a structural error (e.g. missing required locale), **When** the editor attempts to save, **Then** the CMS prevents the save and indicates which field is invalid.

---

### User Story 4 - Incremental Migration with Verification (Priority: P2)

As a product lead, I want to migrate from Keystatic to the new CMS incrementally, verifying that old and new systems produce identical output, so I can be confident no content is lost or altered.

**Why this priority**: A safe, reversible migration protects against regressions in a content set covering 80+ locations × 7 languages.

**Independent Test**: Can be tested by running an automated comparison script that diffs content output from the current system against the new system and reports zero differences.

**Acceptance Scenarios**:

1. **Given** the existing Keystatic-managed content files, **When** the new content reader loads them, **Then** every field value matches the Keystatic reader's output when compared as trimmed strings (whitespace-normalised), accounting for acceptable serialisation differences (YAML key ordering, quote style) that do not affect parsed values.
2. **Given** both systems are configured, **When** an automated verification script runs, **Then** it reports zero differences across all entries and locales.
3. **Given** migration is verified, **When** Keystatic configuration is removed, **Then** the application continues to render all content identically.

---

### User Story 5 - Type-Safe Content Loading (Priority: P2)

As a developer, I want the application to load CMS-managed content with full type safety so that structural errors (missing fields, wrong types) are caught at build time rather than surfacing as runtime bugs.

**Why this priority**: Type safety prevents silent content regressions from reaching production, especially important with 7 locales and complex nested structures.

**Independent Test**: Can be tested by intentionally introducing a schema violation in a content file and confirming the build fails with a clear error message.

**Acceptance Scenarios**:

1. **Given** a content file with a missing required locale field, **When** the application builds, **Then** a type error or schema validation error is raised before deployment.
2. **Given** a valid content file, **When** it is loaded at runtime, **Then** the data conforms to the expected TypeScript types without runtime coercion.

---

### Edge Cases

- What happens when an editor saves a step with an empty translation for one locale? The CMS must enforce that all 7 locale values are present for required translatable fields (heading, description, referenceImageLabel) before allowing a save.
- What happens when two editors modify the same entry concurrently? The CMS MUST detect the conflict (stale base commit) before pushing and present the editor with options: (a) overwrite the remote version with their changes, or (b) discard their changes and reload the latest version. The CMS MUST NOT require the editor to use Git commands or understand merge conflict syntax. If the conflict cannot be resolved automatically, the CMS MUST preserve the editor's changes locally and display a clear message directing them to coordinate with the other editor.
- What happens when a content file is malformed YAML? The application build must fail with a clear error indicating the file and line, rather than silently dropping the entry.
- How is right-to-left content handled for Arabic? The CMS editing UI must present Arabic fields with RTL text direction; the application rendering layer already handles RTL display.
- What happens when a save fails (network error, expired token, Git push rejection)? The CMS MUST display a clear error message indicating the failure reason, retain the unsaved edits in the editor, and allow the user to retry without re-entering data.
- What happens when a GitHub token expires or is revoked while the editor has the CMS open? The CMS MUST detect authentication failure on the next save attempt, display an actionable error message, and prompt the editor to re-authenticate without losing unsaved changes.
- What happens when the push to main is rejected (branch protection rules, required checks)? The CMS MUST display the rejection reason and guide the editor to resolve the issue (e.g. "Branch protection requires a pull request — contact an administrator"). The system MUST NOT silently discard the commit.
- What happens when the GitHub API is unavailable or rate-limited? The CMS MUST display a clear error ("Unable to reach GitHub — please try again in a few minutes") and retain all unsaved edits in the browser. The CMS MUST NOT corrupt or partially save content when the API is unreachable.
- What happens when an entry has zero steps? An entry with an empty step list is valid (e.g. during initial creation). The CMS MUST allow saving an entry with no steps and the application MUST render such entries gracefully (showing only the entry header, no step content).
- What happens if an editor attempts to create an entry with a slug or locationCode that already exists? The CMS MUST reject the creation with a validation error ("An entry with this slug/locationCode already exists") and prevent duplicate entries from being committed.
- What happens when content fields contain special characters (quotes, angle brackets, emoji, CJK characters)? The system MUST preserve all valid Unicode characters without corruption. YAML serialisation MUST properly escape characters that conflict with YAML syntax. The rich-text editor MUST NOT strip or encode characters beyond the inline HTML formatting it manages.
- What happens when animationPath or referenceImage references a file that doesn't exist in the repository? The CMS MUST NOT validate file existence at save time (the asset may be added in a subsequent commit). The application MUST handle missing assets gracefully by rendering a placeholder or omitting the element without crashing.

## Clarifications

### Session 2026-07-23

- Q: Should all three Keystatic collections (customs approval steps, departure locations, routing outcome content) be migrated? → A: Yes, migrate all three collections.
- Q: Does every content edit go live immediately, or is a draft/review workflow needed? → A: Direct to main (live on next deploy); architecture should not preclude adding branch-based PR workflows later.
- Q: Where should the CMS editing interface be hosted and how do editors authenticate? → A: Static/headless admin served from within the existing app (deploys alongside it on Vercel, no separate infrastructure). Auth via GitHub personal access tokens initially; lightweight OAuth (e.g. serverless worker) added later if non-technical editors are onboarded.
- Q: Should description fields use a rich-text editor or raw HTML input? → A: Rich-text editor limited to inline formatting (bold/italic) that outputs HTML — **superseded 2026-07-23** by the FR-005a Gate Finding below: the rich-text editor is deferred; a plain multi-line text widget is used instead.
- Q: What's the maximum number of steps an editor can add to a customs guide entry (FR-006)? → A: No maximum (unbounded).

### Gate Finding 2026-07-23 (T034a)

During implementation, Sveltia CMS's `richtext`/`markdown` widget was verified (via vendor documentation, since it's the CMS this feature adopts) to store its Data Type as a **Markdown string** — HTML output is explicitly listed as a future, not-yet-shipped feature. Using it would silently rewrite existing inline `<strong>`/`<em>` HTML into Markdown syntax (`**bold**`) the first time an editor saves, corrupting content the application renders via `{@html ...}`. FR-005a is therefore DEFERRED: the CMS presents a plain multi-line text field for `description`/`body` (editors can still view and hand-edit the raw HTML source, just without a bold/italic toolbar) until Sveltia CMS ships HTML output support or a custom field type is built.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST allow editors to create, edit, and delete entries across all three content collections (customs approval steps, departure locations, routing outcome content) through a graphical interface without writing code or using Git commands directly.
- **FR-002**: The system MUST support all 7 locales (en, fr, de, es, it, pt, ar) for every translatable field, presenting each locale's input with appropriate text direction.
- **FR-003**: The system MUST persist all content as flat YAML files in the existing GitHub repository (under `packages/triage-web/content/`), with every save committing directly to the main branch and becoming live on the next deployment. The internal file structure may be reorganised during migration (e.g. locale key nesting) provided parsed content values remain identical.
- **FR-004**: The system MUST work within a monorepo structure where the content directory is nested under `packages/triage-web/` rather than at the repository root.
- **FR-004a**: The system architecture MUST NOT preclude adding a branch-based (PR) review workflow in the future, even though initial delivery targets direct-to-main commits. The architecture supports both modes by abstracting the commit target; switching from main to a feature branch requires only a configuration change, not an architectural refactor.
- **FR-004b**: The CMS admin MUST require no separate server, database, or paid hosting infrastructure beyond what already exists (Vercel + GitHub). Editors MUST be able to authenticate using their GitHub credentials (personal access tokens stored in browser localStorage, scoped to `repo` permission) for initial delivery. The architecture MUST support migration to OAuth (GitHub App) without changing the content persistence layer.
- **FR-005**: The system MUST preserve the existing content schema exactly: entries identified by slug and locationCode, containing an ordered list of step objects, each with heading (i18n), description (i18n, allowing inline HTML), animationPath, referenceImage, and referenceImageLabel (i18n).
- **FR-005a**: ~~For fields that contain inline HTML (e.g. description), the CMS MUST present a rich-text editor supporting only bold and italic formatting (outputting `<strong>` and `<em>` tags). Links, images, block elements, strikethrough, and inline code are explicitly excluded.~~ **DEFERRED (2026-07-23 Gate Finding)**: Sveltia CMS's rich-text widget currently outputs Markdown syntax, not HTML, so it cannot satisfy this requirement without corrupting existing content. Until a future iteration adds HTML output support (vendor feature) or a custom field type, the CMS presents inline-HTML fields as plain multi-line text, and editors edit the HTML source directly.
- **FR-006**: The system MUST allow editors to add, reorder, and remove steps within an entry, with no maximum limit on the number of steps.
- **FR-007**: The system MUST validate content against the schema before saving, preventing structurally invalid content from being committed.
- **FR-008**: The application MUST load content with type safety, catching schema violations at build time or deployment time.
- **FR-009**: The system MUST provide a mechanism for editors to preview content changes via a deployed URL (e.g. Vercel deployment triggered by the commit) without cloning the repository or running a local dev server. The editor accesses the preview by navigating to the production URL after the deployment completes.
- **FR-010**: The migration MUST be deliverable incrementally, with the ability to run old and new systems in parallel and verify identical output before removing the old system.
- **FR-011**: The system MUST NOT alter or lose any existing content during migration; all 80+ entries across all locales must be preserved exactly.
- **FR-012**: The system MUST allow an administrator to add a new language (locale) to the content model by editing a configuration file (no application code changes required), so that translatable fields for the new locale become available across all entries in the CMS editor. Adding a locale does not require redeployment of the application beyond a standard content rebuild.
- **FR-013**: The CMS MUST provide a filterable, searchable list view of entries within each collection, allowing editors to locate entries by slug, locationCode, or content keywords without scrolling through the full list.
- **FR-014**: The CMS MUST display a visible saving indicator during commit operations and confirm success or failure upon completion.
- **FR-015**: The CMS MUST require explicit confirmation before deleting an entry or removing a step, displaying the scope of the deletion (e.g. "This will remove all 7 locale translations for this step"). Undo is not required for initial delivery.
- **FR-016**: When a save fails due to a concurrent edit conflict, the CMS MUST handle resolution within its own UI (pull-rebase, last-write-wins with confirmation, or discard-and-reload) without exposing Git merge conflict markers or requiring terminal access.
- **FR-017**: If a content commit causes the CI/CD build to fail (e.g. schema validation failure at build time not caught by CMS-side validation), the system MUST NOT deploy the broken build. The previous successful deployment remains live. The editor is notified of the failure via the CMS UI or deployment status page.
- **FR-018**: The CMS MUST warn the editor before navigating away from a page with unsaved changes (browser `beforeunload` event or equivalent in-app confirmation dialog).

### Non-Functional Requirements

- **NFR-001**: The CMS admin interface MUST load and become interactive within 3 seconds on a standard broadband connection (10 Mbps+). The CMS admin MUST function in the latest two major versions of Chrome, Firefox, Safari, and Edge on desktop. Mobile/tablet support is out of scope for initial delivery.
- **NFR-002**: The CMS admin editing interface MUST meet WCAG 2.1 Level AA for keyboard navigation, focus management, and screen reader compatibility on form inputs and navigation elements.
- **NFR-003**: Content loading in the application MUST add no more than 50ms to server-side rendering time per page.
- **NFR-004**: GitHub personal access tokens MUST be stored in browser localStorage (or sessionStorage if the editor prefers session-only persistence). Tokens MUST NOT be logged, included in error reports, or transmitted to any server other than the GitHub API. The CMS MUST provide a "Sign out" action that clears the stored token.

### Key Entities

- **Customs Guide Entry**: A location-specific guide identified by a slug and locationCode. Contains an ordered list of steps. Slug and locationCode are shared across locales.
- **Step**: An ordered element within a guide entry. Contains translatable fields (heading, description, referenceImageLabel) in 7 locales, plus shared fields (animationPath, referenceImage).
- **Locale**: One of 7 supported languages (en, fr, de, es, it, pt, ar). Arabic requires RTL handling.
- **Departure Location**: A reference entity grouping locations by country (ISO code). Each country contains an ordered list of locations, each with a unique code, name, and locationType (airport, train_station, cruise_port, dropbox, other).
- **Routing Outcome Content**: One of a small set of outcome entries (identified by slug and outcome type) containing translatable heading and body (i18n), plus optional animationPath, image, and shopperPortalUrl.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Editors can open an existing customs guide entry, update a step field across all 7 languages, and save — measured from clicking "Edit" to seeing the save confirmation — within 2 minutes, without touching code or a terminal.
- **SC-002**: 100% of existing content entries (80+ locations × 7 locales) produce byte-identical parsed field values before and after migration, verified by an automated script that loads each entry via both the old and new content readers and compares every field value as a trimmed string (normalising line endings to LF).
- **SC-003**: Every content edit produces a traceable Git commit in the repository within 30 seconds of the editor clicking Save in the CMS UI.
- **SC-004**: Structural content errors (missing required fields, type mismatches) MUST cause either: (a) the CMS to reject the save with a field-level validation error, or (b) the CI build to fail with a non-zero exit code and a clear error message identifying the file and field. No structurally invalid content may reach the production deployment.
- **SC-005**: After an editor saves a content change, the updated content is visible on the production URL within 5 minutes (measured from save confirmation to Vercel deployment completion). The editor can confirm by refreshing the live site or checking the Vercel deployment status dashboard.
- **SC-006**: The old CMS (Keystatic) can be fully removed after migration without any application behaviour change, confirmed by passing the existing test suite and the content comparison check.

## Assumptions

- Editors are product managers who can: navigate a web-based UI, copy-paste a GitHub personal access token from their GitHub settings page, and understand basic content structure (entries, steps, fields). They should not need to write YAML, use a terminal, or understand Git concepts beyond "save = publish".
- The existing YAML content file format and directory structure are the canonical content representation and will be preserved as-is.
- The initial set of 7 locales (en, fr, de, es, it, pt, ar) is the baseline; the system must support adding new locales in the future without code changes.
- Preview leverages Vercel's production deployment pipeline. Since commits go directly to main, each save triggers a production build (typically completing in 1–3 minutes). No separate "preview deployment" infrastructure is needed for the direct-to-main workflow. This assumption has been validated: the current Vercel configuration auto-deploys on main branch pushes. If a branch-based workflow is adopted later, Vercel preview deployments on PRs provide the preview mechanism instead.
- The repository remains the single source of truth for content; no external database or API is introduced.
- Content volume is currently ~101 entries and is expected to remain under 200 entries for the foreseeable future. This is a planning assumption, not a hard architectural limit. If content volume grows significantly (500+ entries), the CMS list view performance and Git commit size should be reassessed.
- Content commits to main trigger a Vercel deployment automatically. There is no coordination gate between content saves and ongoing deployments — each commit triggers its own deployment, and Vercel's queue handles ordering.
- UI i18n strings (button labels, headings, error messages) remain managed separately from content; migrating application-level translations into the CMS is out of scope.
- AI-assisted or automatic translation is explicitly out of scope and will be addressed separately.
- Bulk operations (e.g. adding a new locale's empty fields to all entries simultaneously) are out of scope for initial delivery. When a new locale is added, editors populate entries individually.
- Audit logging beyond Git commit history (e.g. who viewed what, failed save attempts) is out of scope for initial delivery. Git commit metadata provides sufficient traceability.
- Full-text content search across all fields is not required for initial delivery but MUST NOT be precluded architecturally.
- First-time editor onboarding: The CMS MUST display clear instructions when an editor first accesses the admin UI without a configured token, guiding them to generate a GitHub PAT with `repo` scope and paste it into the CMS settings. The system MUST validate the token on entry.

## Dependencies

- **GitHub API**: The CMS requires GitHub API access for all save operations. If GitHub experiences an outage, editors cannot save content. No offline editing or local queue is provided for initial delivery. Acceptable degradation: editors can continue working in the CMS UI (edits retained in browser memory) and retry saving once GitHub is restored.
- **Vercel deployment pipeline**: Content becomes live only after Vercel completes a build. Build failures block deployment; the previous successful deployment remains live.
