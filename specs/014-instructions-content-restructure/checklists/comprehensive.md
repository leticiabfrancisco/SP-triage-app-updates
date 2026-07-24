# Comprehensive Requirements Checklist: Instructions Content Restructure

**Purpose**: Author self-review of `spec.md` (and its interplay with `plan.md`) before/alongside planning refinement — validates completeness, clarity, consistency, measurability, and coverage of the requirements across content/i18n, UX numbering & fallback logic, and schema/migration concerns.
**Created**: 2026-07-21
**Feature**: [spec.md](../spec.md)

**Note**: This checklist tests the requirements as written, not the implementation. All items below were resolved on 2026-07-21 by editing `spec.md` directly (see inline resolution notes).

## Requirement Completeness

- [x] CHK001 Are requirements defined for what happens when a departure location has zero customs-approval sub-steps (vs. the documented 1-or-2 case)? [Edge Case, Gap, Spec §Edge Cases] — *Resolved: added Edge Case stating zero sub-steps is an unsupported authoring defect, not a runtime state.*
- [x] CHK002 Is the maximum number of customs-approval sub-steps per location bounded/specified, or is the numbering logic assumed to only ever need to support 1-2? [Completeness, Spec §FR-003] — *Resolved: FR-003/Edge Cases now state numbering MUST NOT hard-code a max and must support any count, even though today's data is 1-2.*
- [x] CHK003 Are requirements defined for how the final outcome step's heading/description differ (if at all) between "digital-customs" and "send-to-planet", beyond "outcome-specific"? [Completeness, Spec §US1 Acceptance Scenario 3] — *Resolved: US1 Scenario 3 now clarifies text is whatever is already authored per outcome; this feature only adds animation/image.*
- [x] CHK004 Are requirements defined for what data must be present on a "country-level content entry" (FR-005) beyond name/type, e.g. ordering of locations within a country, uniqueness constraints on location codes? [Gap, Spec §FR-005] — *Resolved: FR-005/Key Entities now state code uniqueness is collection-wide and ordering is unconstrained.*
- [x] CHK005 Are requirements defined for how a customs-approval-steps entry's link to a departure location (FR-006) is expressed/validated after grouping (e.g. required field, referential-integrity check)? [Gap, Spec §FR-006] — *Resolved: FR-006 now specifies the plain location-code link and mandates validation before publishing.*
- [x] CHK006 Are requirements defined for what "shared content library" images/animations are authoritative when multiple asset variants exist for the same location (e.g. airport photo vs. generic country photo)? [Gap, Spec §FR-008] — *Resolved: FR-008 now requires the most specific asset to be preferred over a more general one.*
- [x] CHK007 Are requirements defined for whether newly-added countries/locations require review or approval before being considered "complete" (SC-003), or is source-library content authoritative as-is? [Gap, Spec §Assumptions] — *Resolved: new FR-012 states no separate review/approval workflow is required.*
- [x] CHK008 Are requirements defined for how many languages must have translated copy before a location is considered to have "complete" content (SC-003), given English-fallback is allowed? [Completeness, Spec §SC-003] — *Resolved: FR-010/SC-003 now define "complete" as resolving via fallback to non-empty text in every language.*

## Requirement Clarity

- [x] CHK009 Is "sequentially-numbered step ... starting at 1" (FR-001) unambiguous about whether numbering resets per screen-load or is otherwise stateful? [Clarity, Spec §FR-001] — *Resolved: FR-001 now states numbering is computed fresh/stateless on every render.*
- [x] CHK010 Is "immediately following the last customs-approval sub-step" (FR-002) precise enough to rule out any intervening non-numbered content (e.g. dividers, headings) between sub-steps and the outcome step? [Clarity, Spec §FR-002] — *Resolved: FR-002 now explicitly rules out intervening non-numbered content.*
- [x] CHK011 Is "reduced by at least 80%" (SC-002) clearly defined with a stated baseline (e.g. current per-country file count) and measurement method? [Measurability, Spec §SC-002] — *Resolved: SC-002 now states the 12-file Spain baseline and scopes the criterion to migration, not new countries.*
- [x] CHK012 Is "complete, viewable ... content" (SC-003) defined with objective, checkable criteria (e.g. non-empty heading/description in every supported language via fallback) rather than a subjective judgment? [Measurability, Spec §SC-003] — *Resolved: SC-003 now gives the objective non-empty-via-fallback definition.*
- [x] CHK013 Is "explicit, intentional fallback to the generic placeholder" (SC-004) distinguishable, in requirement terms, from an accidental missing-asset case? [Clarity, Spec §SC-004] — *Resolved: SC-004 now states absence of the field is itself the intentional signal; only a dangling reference is a violation.*
- [x] CHK014 Is "identically (same steps, same numbering position ... same imagery)" (SC-005) specific enough to be verified without ambiguity about what counts as "identical" (e.g. pixel-identical vs. same asset reference)? [Measurability, Spec §SC-005] — *Resolved: SC-005 now defines "identically" as same underlying data values, not byte-identical markup.*
- [x] CHK015 Is the term "shared content library" consistently scoped (i18n locales + images + animations) every time it is referenced across the spec, or could a reader interpret it differently in different requirements? [Consistency, Spec §Assumptions] — *Resolved: added an explicit Assumptions bullet defining the umbrella term.*

## Requirement Consistency

- [x] CHK016 Do FR-004 (animation fallback for routing-outcome content) and the Edge Cases section's fallback-order statement agree on the exact fallback order (animation → image → placeholder) with no contradiction elsewhere in the spec? [Consistency, Spec §FR-004] — *Verified consistent; no change needed.*
- [x] CHK017 Are the language-fallback rules stated in FR-010 and the Assumptions section (English fallback, Arabic no source copy) consistent with each other and with SC-003's "100% ... in every supported application language" claim? [Consistency, Spec §FR-010] — *Resolved: Assumptions now explicitly cross-references that Arabic's fallback satisfies SC-003.*
- [x] CHK018 Do US2's acceptance scenarios and FR-006 agree on what "identical...behavior as before" means for existing Spain locations after grouping? [Consistency, Spec §US2] — *Verified consistent; no change needed.*
- [x] CHK019 Is the country-grouping requirement (FR-005) consistent with FR-011's requirement that all new locations remain individually selectable in the trip-details picker (i.e. grouping is a content-authoring concern, not a picker-UX concern)? [Consistency, Spec §FR-011] — *Resolved: FR-005 now explicitly states grouping must not change the picker, which continues per FR-011.*

## Acceptance Criteria Quality

- [x] CHK020 Can "0 required carousel interactions to see all content" (SC-001) be objectively verified from the requirements alone (e.g. is "carousel interaction" defined anywhere)? [Measurability, Spec §SC-001] — *Resolved: SC-001 now defines "carousel interaction" explicitly.*
- [x] CHK021 Does SC-004's "100% ... include an animation or image asset (or an explicit, intentional fallback)" provide a testable pass/fail condition, or does the parenthetical make it unfalsifiable? [Measurability, Spec §SC-004] — *Resolved: same SC-004 update as CHK013 makes the condition falsifiable (only dangling references violate it).*
- [x] CHK022 Are acceptance scenarios for US3 (Acceptance Scenario 2 and 3) specific enough to determine, for any given new location, which of "has reference image/animation" vs. "no dedicated animation" applies without inspecting the implementation? [Ambiguity, Spec §US3] — *Resolved: US3 Scenario 2 now states this is determined by asset presence in the shared content library at authoring time.*

## Scenario Coverage

- [x] CHK023 Are requirements defined for the primary flow where a location has exactly 1 customs-approval sub-step? [Coverage, Spec §US1 Acceptance Scenario 1] — *Already covered; verified, no change needed.*
- [x] CHK024 Are requirements defined for the primary flow where a location has exactly 2 customs-approval sub-steps? [Coverage, Spec §US1 Acceptance Scenario 2] — *Already covered; verified, no change needed.*
- [x] CHK025 Are requirements defined for the alternate flow where a traveller's routing outcome is "send-to-planet" specifically (vs. only "digital-customs")? [Coverage, Spec §US1 Acceptance Scenario 3] — *Already covered; verified, no change needed.*
- [x] CHK026 Are requirements defined for the content-maintainer's workflow when editing an existing single location within an already-grouped country entry (vs. only the initial migration)? [Coverage, Gap, Spec §US2] — *Resolved: added US2 Acceptance Scenario 3 covering single-location edits within a grouped entry.*
- [x] CHK027 Are requirements defined for the scenario where a new country is added after this feature ships (ongoing maintenance), not just the one-time bulk addition in US3? [Coverage, Spec §US2 Acceptance Scenario 2] — *Already covered by existing US2 Scenario 2; verified, no change needed.*
- [x] CHK028 Are non-functional/content-authoring scenarios (e.g. re-running the one-time content generation without duplicating existing entries) addressed in requirements? [Coverage, Gap] — *Resolved: added US2 Acceptance Scenario 4 covering idempotent re-runs.*

## Edge Case Coverage

- [x] CHK029 Are requirements defined for a departure location that exists in the picker but has no matching customs-approval-steps entry at all (not just missing assets)? [Edge Case, Gap] — *Resolved: added Edge Case + reference to FR-007 as a required-content gap, not a runtime state.*
- [x] CHK030 Are requirements defined for what happens if a customs-approval-steps entry's location code does not match any location in the grouped country content (broken linkage post-migration)? [Edge Case, Spec §Edge Cases] — *Resolved: added Edge Case cross-referencing FR-006's validation requirement.*
- [x] CHK031 Are requirements defined for a location whose source copy exists in some non-English languages but not others (partial translation coverage), beyond the general "existing fallback-to-English convention applies" statement? [Edge Case, Spec §Edge Cases] — *Resolved: Edge Cases now clarify fallback applies per-field and doesn't disqualify "complete" status.*
- [x] CHK032 Are requirements defined for the routing-outcome step when it has an animation but the sanitizer strips unsupported markup from its accompanying text (e.g. Austria's video-link case mentioned in the plan)? [Edge Case, Gap] — *Resolved: added Edge Case stating existing sanitizer behavior applies unchanged.*
- [x] CHK033 Are requirements defined for how duplicate or conflicting location codes across countries (if any exist in the shared content library) should be resolved? [Edge Case, Gap] — *Resolved: added Edge Case + FR-005 uniqueness requirement.*

## Non-Functional Requirements

- [x] CHK034 Are there requirements (or an explicit statement of no requirement) for content-load performance as the number of departure-location and customs-approval-steps entries grows ~7x (from 12 to ~87 locations)? [Gap, Non-Functional] — *Resolved: added explicit Assumptions bullet stating no new performance requirement.*
- [x] CHK035 Are there requirements for accessibility of the new continuously-numbered step list (e.g. heading structure, screen-reader step announcements) now that carousel-specific ARIA/controls are removed? [Gap, Non-Functional] — *Resolved: added explicit Assumptions bullet stating no new accessibility requirement beyond reusing `NumberedStep`.*
- [x] CHK036 Are there requirements governing content-maintainer permissions/workflow for editing a shared per-country file (e.g. concurrent-edit conflict handling) versus the previous one-file-per-location model? [Gap, Non-Functional] — *Resolved: added explicit Assumptions bullet stating no new permissions/concurrency workflow is introduced.*

## Dependencies & Assumptions

- [x] CHK037 Is the assumption that "only some countries/locations currently have dedicated animations" validated against an actual inventory, or is it asserted without a verification requirement? [Assumption, Spec §Assumptions] — *Resolved: Assumptions now states this is based on a one-time inventory taken at authoring time, not an ongoing verification requirement.*
- [x] CHK038 Is the dependency on the shared content library's existing text being authoritative (no new translation work commissioned) explicitly acknowledged as a scope boundary the reader should not expect to be addressed? [Assumption, Spec §Assumptions] — *Already explicit; verified, no change needed.*
- [x] CHK039 Is the assumption that routing-decision logic (digital-customs vs. send-to-planet) is unchanged by this feature cross-checked against FR-002/FR-004 to ensure no requirement implicitly depends on new routing behavior? [Assumption, Spec §Assumptions] — *Resolved: Assumptions now explicitly states no FR depends on new/different routing-decision behavior.*

## Ambiguities & Conflicts

- [x] CHK040 Is there a requirement or convention establishing an ID/traceability scheme for the 11 new countries' content entries (e.g. country code as key), to avoid ambiguity when cross-referencing spec, data-model, and content files? [Traceability, Gap] — *Resolved: Key Entities now states the country's lowercase ISO code is the cross-referencing identifier.*

## Notes

- Focus: Comprehensive coverage across content/i18n completeness, UX numbering & fallback logic, and schema/migration integrity (all three domains selected).
- Depth: Standard (40 items).
- Audience/Timing: Author self-review of `spec.md`, ahead of/alongside `plan.md` refinement.
- Resolution pass (2026-07-21): all 40 items resolved by editing `spec.md` — new Edge Cases, FR-012, expanded FR-001/002/003/005/006/008/010, Key Entities detail, measurable Success Criteria wording, additional US2 acceptance scenarios, and new Assumptions bullets covering non-functional scope boundaries.
- This checklist intentionally does not duplicate the existing generic spec-quality gate in [requirements.md](./requirements.md); it targets domain-specific requirement-quality gaps surfaced by this feature's spec and plan.
