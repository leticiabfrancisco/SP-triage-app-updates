# Spec Quality Checklist: CMS Migration (Keystatic Replacement)

**Purpose**: Validate requirements completeness, clarity, consistency, and coverage for peer review
**Created**: 2026-07-23
**Feature**: [spec.md](../spec.md)

## Requirement Completeness

- [x] CHK001 - Are error feedback requirements defined for when the CMS fails to commit to GitHub (network error, auth failure, merge conflict)? [Gap]
- [x] CHK002 - Are requirements specified for how editors discover and navigate entries in a list of 80+ locations? [Gap]
- [x] CHK003 - Are requirements defined for what editors see during save operations (loading states, progress indicators)? [Gap]
- [x] CHK004 - Are browser/device support requirements specified for the CMS admin UI? [Completeness, Gap]
- [x] CHK005 - Are requirements defined for how a new locale is actually added (FR-012 says "without code changes" but doesn't specify the mechanism or who performs it)? [Completeness, Spec §FR-012]
- [x] CHK006 - Are accessibility requirements specified for the CMS admin editing interface? [Gap]
- [x] CHK007 - Are requirements defined for the CMS admin's behaviour when the editor's GitHub token expires or is revoked mid-session? [Gap]
- [x] CHK008 - Are requirements specified for content search, filtering, or sorting within the CMS editor? [Gap]
- [x] CHK009 - Are requirements defined for what happens when a Git push to main is rejected (e.g. branch protection, force-push policy)? [Gap]
- [x] CHK010 - Are deletion confirmation/undo requirements specified for destructive operations (removing entries or steps)? [Gap]

## Requirement Clarity

- [x] CHK011 - Is "within 2 minutes" (SC-001) measured from a defined start point (e.g. opening entry, navigating to CMS, or first keystroke)? [Clarity, Spec §SC-001]
- [x] CHK012 - Is "reasonable timeframe" (US3 AC1) quantified with specific timing? SC-005 gives "5 minutes" — are these aligned? [Clarity, Spec §US3]
- [x] CHK013 - Is the content file format decisively specified? FR-003 lists "YAML, JSON, or other" — is this intentionally open or should it be pinned? [Clarity, Spec §FR-003]
- [x] CHK014 - Is "limited to inline formatting (bold, italic)" (FR-005a) an exhaustive list? Are links, strikethrough, or inline code explicitly included or excluded? [Clarity, Spec §FR-005a]
- [x] CHK015 - Is "technically comfortable product managers" (Assumptions) defined with concrete capabilities (e.g. can use a browser, can paste a token)? [Clarity, Assumptions]
- [x] CHK016 - Is "within 30 seconds of saving" (SC-003) measured from the editor clicking Save or from the CMS acknowledging the save? [Clarity, Spec §SC-003]
- [x] CHK017 - Is "without requiring a local development environment" (FR-009) defined — does it include or exclude logging into a deployed preview URL? [Clarity, Spec §FR-009]

## Requirement Consistency

- [x] CHK018 - Do FR-003 (direct-to-main commits) and the Edge Case (merge conflict via "standard Git resolution") align with FR-001 (no Git commands)? How does an editor resolve a merge conflict without Git? [Conflict, Spec §FR-001/FR-003/Edge Cases]
- [x] CHK019 - Do FR-003 (commit directly to main) and FR-004a (must not preclude branch-based PR workflow) create architectural tension that should be explicitly reconciled? [Consistency, Spec §FR-003/FR-004a]
- [x] CHK020 - Are the "preview" mechanisms in US3 and FR-009 consistent with the assumption that Vercel preview deployments are used (previews typically require a branch/PR, not main)? [Consistency, Spec §FR-009/Assumptions]
- [x] CHK021 - Is the authentication model (GitHub PAT initially, OAuth later) consistent across FR-004b, Assumptions, and Edge Cases? [Consistency, Spec §FR-004b]

## Acceptance Criteria Quality

- [x] CHK022 - Can SC-002 ("render identically") be objectively measured — is "identically" defined (pixel-perfect, DOM-equivalent, content-byte-match)? [Measurability, Spec §SC-002]
- [x] CHK023 - Is SC-004 ("caught before production") testable — is there a defined gate (CI check, build failure, deploy block)? [Measurability, Spec §SC-004]
- [x] CHK024 - Can SC-005 ("verify visually within 5 minutes") be objectively confirmed — who triggers the preview and what counts as "available"? [Measurability, Spec §SC-005]
- [x] CHK025 - Are US4 acceptance scenarios (byte-for-byte match) achievable given potential YAML serialisation differences (key ordering, quoting, trailing newlines)? [Measurability, Spec §US4]

## Scenario Coverage

- [x] CHK026 - Are requirements defined for the first-time editor onboarding flow (account setup, token creation, initial CMS access)? [Coverage, Gap]
- [x] CHK027 - Are requirements specified for bulk operations (e.g. adding a new locale to all 87 entries at once vs. one-by-one)? [Coverage, Gap]
- [x] CHK028 - Are requirements defined for what happens when an editor's save races with a CI deployment (content committed but deploy in progress)? [Coverage, Gap]
- [x] CHK029 - Are recovery flow requirements specified for when a commit introduces a build failure (rollback, revert, notification)? [Coverage, Recovery Flow, Gap]
- [x] CHK030 - Are requirements defined for how the system behaves when the GitHub API is unavailable or rate-limited? [Coverage, Exception Flow, Gap]

## Edge Case Coverage

- [x] CHK031 - Are requirements defined for entries with zero steps (is an empty step list valid)? [Edge Case, Gap]
- [x] CHK032 - Are maximum limits specified for steps per entry, characters per field, or file size? [Edge Case, Gap]
- [x] CHK033 - Is behaviour specified for duplicate slugs or locationCodes across entries? [Edge Case, Gap]
- [x] CHK034 - Are requirements defined for content fields containing special characters (quotes, angle brackets, Unicode beyond Latin/Arabic)? [Edge Case, Gap]
- [x] CHK035 - Is behaviour specified when animationPath or referenceImage references a file that doesn't exist in the repository? [Edge Case, Gap]

## Non-Functional Requirements

- [x] CHK036 - Are performance requirements for the CMS admin specified in the spec (not only in the plan)? [Gap, NFR]
- [x] CHK037 - Are security requirements for token storage in the browser specified (localStorage, sessionStorage, HttpOnly cookie)? [Gap, NFR]
- [x] CHK038 - Are data loss prevention requirements defined (e.g. unsaved changes warning on navigation away)? [Gap, NFR]
- [x] CHK039 - Are audit/observability requirements specified beyond Git commit history (e.g. who edited what, when, via the admin UI)? [Gap, NFR]

## Dependencies & Assumptions

- [x] CHK040 - Is the assumption "Vercel preview deployments" (for FR-009/US3) validated — does the current Vercel configuration support preview deployments for content-only changes on main? [Assumption]
- [x] CHK041 - Is the assumption "fewer than 200 entries" documented as a hard constraint or a current observation — what happens if content grows beyond this? [Assumption]
- [x] CHK042 - Is the dependency on GitHub API availability documented with fallback or degradation requirements? [Dependency, Gap]

## Notes

- Existing `requirements.md` checklist confirms spec structure and readiness; this checklist evaluates deeper requirements quality for peer review.
- The spec is well-structured with clear user stories and acceptance scenarios. Most gaps are in exception/recovery flows and non-functional requirements for the CMS admin UI itself.
- The consistency tension between "no Git commands for editors" and "standard Git merge conflict resolution" (CHK018) is the most significant issue to resolve before implementation.
