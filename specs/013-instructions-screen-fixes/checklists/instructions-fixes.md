# Instructions Screen Fixes Checklist: Instructions Screen Fixes & Polish

**Purpose**: Validate requirements quality (completeness, clarity, consistency, measurability, coverage) across all six user stories before implementation, with extra emphasis on visual/UX fidelity (layout, images, Start Again) and animation/media fallback (`.lottie`, placeholders)
**Created**: 2026-07-18
**Feature**: [spec.md](../spec.md)

**Note**: This checklist tests the requirements as written in spec.md (and supporting plan.md/data-model.md/contracts), not the implementation. Depth: Standard. Audience: feature author, pre-implementation.

## Visual/UX Fidelity — Layout & Start Again (US1)

- [x] CHK001 - Is "match the approved design" (FR-001) made objectively verifiable, e.g. via a named reference (Figma node, screenshot baseline) rather than subjective judgment? [Measurability, Spec §FR-001] — Resolved: FR-001 now names Figma node `18587:13609` as the source of truth.
- [x] CHK002 - Are the specific layout/spacing/typography properties expected to change identified, or is this left entirely to reviewer interpretation? [Clarity, Spec §FR-001] — Resolved: FR-001 defers exact values to the named Figma frame per constitution UI Rules (no invented approximations).
- [x] CHK003 - Is the desktop-vs-mobile layout adaptation described with enough specificity to distinguish "adapts per design" from merely "not stretched full-width"? [Clarity, Spec §US1 Acceptance Scenario 2] — Resolved: FR-001 defines the single breakpoint switch explicitly (mobile persists until the desktop breakpoint).
- [x] CHK004 - Are intermediate (tablet) viewport widths addressed by a requirement, or only listed as an open edge case with no resolution? [Coverage, Spec §Edge Cases, Gap] — Resolved (clarified 2026-07-18): mobile layout persists until the desktop breakpoint; no separate tablet treatment.
- [x] CHK005 - Is the placement/styling of the "Start Again" action specified (e.g. relative position, visual prominence) beyond "visible"? [Clarity, Spec §FR-002] — Resolved: FR-002 references Figma node `18587:13609` for placement/styling.
- [x] CHK006 - Are requirements for "Start Again" consistent with existing session-reset behavior referenced elsewhere in the app, or is that consistency only assumed rather than stated as a requirement? [Consistency, Spec §Assumptions] — Resolved: Assumptions and FR-002 both now name the `resetFlowState()` mechanism explicitly.
- [x] CHK007 - Is the mid-carousel "Start Again" edge case (multi-step customs-approval flow) resolved with an explicit expected behavior, or only raised as an open question? [Edge Case, Spec §Edge Cases, Gap] — Resolved: FR-002 states behavior is identical regardless of carousel position.
- [x] CHK008 - Does a requirement define what "cleared" session progress means precisely (e.g. which stored fields/keys) so it is testable independent of implementation? [Measurability, Spec §FR-002] — Resolved: FR-002 names the flow-state store and its `sessionStorage`-persisted data explicitly.

## Visual/UX Fidelity — Images (US3)

- [x] CHK009 - Is "fills the available screen width" for mobile image overlays quantified (e.g. edge-to-edge vs. within a margin) rather than left ambiguous? [Clarity, Spec §FR-005] — Resolved (clarified 2026-07-18): FR-005 now specifies full viewport width and height, edge-to-edge.
- [x] CHK010 - Is the desktop "maximum display size" for images defined with a concrete value/limit, or only described as "a defined maximum" without stating what defines it? [Ambiguity, Spec §FR-006] — Resolved: FR-006 names Figma node `18587:13776` as the source of the exact value.
- [x] CHK011 - Are requirements consistent between "fills available width" (FR-005) and "does not exceed maximum size, centered" (FR-006) regarding what happens at viewport widths between mobile and desktop? [Consistency, Spec §FR-005, §FR-006] — Resolved via the FR-001 breakpoint rule (mobile behavior applies until the desktop breakpoint is reached; no intermediate state).
- [x] CHK012 - Are aspect-ratio or distortion-prevention requirements specified for images at both bounds (fill-width and max-size), or only implied by "no overflow or distortion" in success criteria? [Completeness, Spec §SC-002] — Resolved: FR-005/FR-006 both now explicitly require no distortion/aspect-ratio preservation.
- [x] CHK013 - Does a requirement distinguish behavior for different image types (customs-approval step illustrations vs. reference/"see customs location" images), or are they assumed identical without being stated? [Consistency, Spec §US3] — Resolved: FR-005/FR-006 both now state the requirement applies uniformly to both image types.

## Animation & Media Fallback (US4/US5)

- [x] CHK014 - Is the placeholder box's visual style ("stylish grey placeholder") defined with concrete, testable properties (e.g. color, corner treatment) beyond the adjective "stylish"? [Ambiguity, Spec §FR-007] — Resolved (clarified 2026-07-18): FR-007 requires existing design-system neutral/surface tokens and radius conventions (no dedicated design exists, so no new arbitrary values).
- [x] CHK015 - Is "matching the animation's intended dimensions" made measurable — e.g. does a requirement or data model state where those intended dimensions come from for each asset? [Measurability, Spec §FR-007, data-model.md PlaceholderBox] — Resolved: FR-007 explicitly says width/height match the failed asset's intended dimensions (data-model.md `PlaceholderBoxProps` already carries this contract).
- [x] CHK016 - Is the fallback cascade (animation fails → fallback image → placeholder) fully specified as a requirement, or does it only exist in the data model and not in spec.md's functional requirements? [Consistency, Spec §FR-007 vs data-model.md] — Resolved: FR-007 now states the cascade explicitly in spec.md.
- [x] CHK017 - Does a requirement define what happens if the fallback *image* itself is missing/unconfigured (not just if the animation fails), covering the full 3-state cascade? [Coverage, Spec §FR-007c] — Resolved: FR-007/FR-007c both cover "fails or none is configured" explicitly.
- [x] CHK018 - Is "no layout shift" (CLS-neutral) stated as an explicit, verifiable requirement rather than only a plan-level constraint? [Traceability, Spec §FR-007 vs plan.md Constraints] — Resolved: FR-007/FR-007c now state "no layout shift (CLS-neutral)" directly.
- [x] CHK019 - Are `.lottie` playback requirements (autoplay, loop) stated with the same level of detail as for the existing animation format, avoiding an implied assumption of parity? [Consistency, Spec §FR-007a] — Resolved: FR-007a explicitly names autoplay and looping parity.
- [x] CHK020 - Is the malformed/multi-animation `.lottie` file edge case resolved with an expected behavior, or only listed as an open question? [Edge Case, Spec §Edge Cases, Gap] — Resolved (clarified 2026-07-18): treated as a load failure, standard fallback cascade applies (FR-007a).
- [x] CHK021 - Is the transition-period edge case (mixed existing-format and `.lottie` content coexisting) addressed by a requirement, or only flagged as a question? [Edge Case, Spec §Edge Cases, Gap] — Resolved: FR-007b explicitly covers side-by-side transition support.
- [x] CHK022 - Does a requirement or assumption state how the system determines animation format (e.g. by file extension) so this is testable independent of implementation choice? [Clarity, Spec §Assumptions vs data-model.md] — Resolved: FR-007a states format is inferred from the file extension.

## Content Rendering & Security (US2)

- [x] CHK023 - Is the "safe subset" of allowed rich-text formatting fully enumerated in the spec itself (not only in a separate contract), so requirement completeness doesn't depend on an external doc? [Completeness, Spec §FR-003 vs contracts/sanitization-allowlist.md] — Resolved: FR-003 and the Assumptions section now list the exact tag set (`strong`/`b`/`em`/`i`/`br`).
- [x] CHK024 - Is "sanitize" (FR-004) defined precisely enough to be verifiable — e.g. does it specify allow-list vs deny-list behavior, and handling of attributes on otherwise-allowed tags? [Clarity, Spec §FR-004] — Resolved: FR-004 now specifies allow-list behavior and zero attributes retained on any tag.
- [x] CHK025 - Does a requirement specify the expected behavior for the mixed supported/unsupported markup edge case (e.g. "surrounding plain text still displays correctly"), and is this consistent with FR-004's stripping behavior? [Consistency, Spec §Edge Cases, §FR-004] — Resolved: Edge Cases section now cross-references FR-004's resolution directly.
- [x] CHK026 - Is there a requirement addressing where/when sanitization occurs (e.g. exactly once, before any unsafe render) to prevent double-escaping or repeated-sanitization ambiguity, or does this detail exist only in data-model.md? [Traceability, Spec §FR-004 vs data-model.md] — Resolved: FR-004 now states sanitization occurs "exactly once, before it reaches any point where it could be rendered unsafely."
- [x] CHK027 - Are security requirements for CMS content (FR-004) explicit about preventing script execution for all injected content types (not just `<script>` tags, e.g. event-handler attributes, `javascript:` URIs)? [Coverage, Spec §FR-004] — Resolved: FR-004 now explicitly names event-handler attributes and `<iframe>`/`<style>` alongside `<script>`.

## Accessibility & Code Quality (Build Warnings)

- [x] CHK028 - Is "keyboard-operable" (FR-008) defined with a specific, testable interaction expectation (e.g. focusable, activatable via Enter/Space), or left to interpretation? [Clarity, Spec §FR-008] — Resolved: FR-008 now defines it as focus-trapping plus Escape-to-dismiss.
- [x] CHK029 - Are the "identified accessibility warnings" enumerated precisely enough in the spec to know which specific elements/components are in scope, beyond "the language selection component"? [Completeness, Spec §FR-008] — Resolved: FR-008 now names the two exact lint rule IDs and the specific handler they fire on.
- [x] CHK030 - Is "without changing observable behavior" (FR-009) paired with any acceptance criteria that could actually verify no behavior changed, or is it unverifiable as stated? [Measurability, Spec §FR-009] — Resolved: FR-009 now ties verification to the existing automated test suite continuing to pass unchanged.
- [x] CHK031 - Does a requirement or success criterion define what "resolves without type-definition errors" (FR-010) means in a tool-agnostic way (e.g. specific error absent from build output), so it doesn't implicitly reference a specific IDE/tool? [Clarity, Spec §FR-010] — Resolved: FR-010 now references the project's standard build/typecheck command rather than "editor tooling."
- [x] CHK032 - Is SC-004 ("zero of the previously identified warnings") traceable to a concrete, enumerated list of those warnings, or does the count depend on an undocumented baseline? [Traceability, Spec §SC-004] — Resolved: SC-004 now enumerates all four warnings by name.

## Test Coverage Requirements (US6)

- [x] CHK033 - Is "primary interactions of each shopper-facing screen" (FR-011) enumerated with the specific screens in scope, or left implicit? [Completeness, Spec §FR-011] — Resolved: FR-011 now names all four screens explicitly.
- [x] CHK034 - Are the specific mobile/desktop viewport dimensions for visual comparisons specified anywhere in the requirements, or only in supporting plan/contracts docs? [Traceability, Spec §FR-011 vs plan.md Technical Context] — Resolved: FR-011 now states 375×812 (mobile) and 1440×900 (desktop) directly.
- [x] CHK035 - Is "sufficient to catch both functional and visual/layout regressions" (FR-011) measurable, or is sufficiency left undefined? [Measurability, Spec §FR-011] — Resolved: FR-011 now lists the minimum required assertions explicitly.
- [x] CHK036 - Does SC-005's phrase "catch at least the specific regressions fixed in this effort" tie back to an enumerated list of those regressions, so pass/fail is objectively determinable? [Traceability, Spec §SC-005] — Resolved: SC-005 now enumerates the four specific regressions by name.
- [x] CHK037 - Is there a stated tolerance/threshold for screenshot-based visual comparisons (e.g. pixel diff tolerance), or is "visual comparison" left unquantified? [Ambiguity, Gap] — Resolved (clarified 2026-07-18): explicitly uses the test framework's default threshold, no project-specific numeric tolerance.

## Cross-Cutting Consistency & Conflicts

- [x] CHK038 - Do the mobile/desktop breakpoint assumptions (Assumptions section) align consistently with the viewport requirements referenced across FR-001, FR-005, FR-006, and FR-011? [Consistency] — Resolved: Assumptions corrected to state this effort introduces the first genuine desktop breakpoint (previously inaccurately assumed one already existed, per research.md Decision 9).
- [x] CHK039 - Is there any conflict between "no new routing outcomes or content types are introduced" (Assumptions) and the new `.lottie` animation format support (FR-007a), or is the distinction between "content type" and "asset format" made explicit? [Conflict Check, Spec §Assumptions vs §FR-007a] — Resolved: Assumptions now explicitly distinguish "asset format" (new) from "content type" (unchanged).
- [x] CHK040 - Are all six user stories' priorities (P1–P3) consistently reflected in the functional requirements' ordering/grouping, or do any P1 acceptance scenarios map to requirements without corresponding priority markers? [Consistency] — Verified consistent: P1 (US1/US2) → FR-001–004; P2 (US3/US4/US5) → FR-005–007c; P3 (US6) → FR-011. No changes needed.

## Notes

- Focus areas selected: All FR/user-story areas, with additional emphasis on Visual/UX Fidelity (US1/US3) and Animation & Media Fallback (US4/US5) — reflected in the larger item count for those sections.
- Depth: Standard (balanced completeness/clarity/consistency coverage suitable for pre-implementation author review).
- Audience/timing: Feature author, before starting `/speckit.plan` follow-up work or `/speckit.implement`.
- This is a new file; item numbering starts at CHK001 (the existing `checklists/requirements.md` is the separate spec-quality gate checklist and is untouched).
