# Feature Specification: Instructions Screen Fixes & Polish

**Feature Branch**: `012-web-triage-integrations`

**Created**: 2026-07-18

**Status**: Draft

**Input**: User description: "Keep in the same branch but look to fix the following issues: Styling and layout of instructions screen - including start again button (Figma node 18587:13609); HTML content is not rendered from the CMS i.e. <strong>Departures area</strong>; All images should be in an overlay fitting the width of the screen or maximum size of image if on desktop (Figma node 18587:13776); review Svelte/TypeScript build warnings (a11y click/keyboard handlers on LanguageSheet, unused CSS selector, unused InstructionsScreen export, tsconfig missing 'node' type definitions) and fix where appropriate; show a stylish grey placeholder box when Lottie animations fail to render, to preserve layout; review all screens against their designs and add Playwright test coverage for full functional/visual regression coverage."

## Clarifications

### Session 2026-07-18

- Q: When a reference/step image (not an animation) fails to load on the Instructions screen, what should shoppers see? → A: Show the same generic grey placeholder box (matching dimensions) already used for failed animations
- Q: What form should the automated regression coverage in User Story 6 (FR-011/SC-005) take? → A: Both functional assertions (interactions/content) and Playwright screenshot-based visual comparisons at key viewports for each screen
- Q: What layout behavior should apply at tablet/intermediate viewport widths between the mobile and desktop breakpoints? → A: The mobile layout persists at all widths until the desktop breakpoint is reached; there is no separate tablet treatment
- Q: Should images fill the full viewport width on mobile, or just the existing content container's width? → A: Full viewport width and height, per design (edge-to-edge overlay)
- Q: What should happen when a `.lottie` file is malformed or contains more than one bundled animation? → A: Treated as a load failure; the standard fallback cascade (fallback image, then placeholder box) applies
- Q: Should Playwright visual regression comparisons use an explicit numeric pixel-diff tolerance? → A: No; use the test framework's built-in default threshold
- Q: What visual style should the placeholder box use, given there is no specific design for it? → A: Use existing design-system neutral/surface tokens and corner-radius conventions so it looks in-keeping with the rest of the UI, rather than inventing new arbitrary values

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Instructions Screen Matches Approved Design (Priority: P1)

A shopper viewing the Instructions screen sees a layout, spacing, typography, and a "Start Again" action that match the approved design, on both mobile and desktop viewports.

**Why this priority**: The Instructions screen is the final, most information-dense screen shoppers see before completing their journey; a mismatched or broken layout undermines trust in the refund process and blocks sign-off against the design handoff.

**Independent Test**: Can be fully tested by opening the Instructions screen at mobile and desktop breakpoints and visually comparing it to the design, and by confirming the "Start Again" action is visible, correctly styled, and returns the shopper to the start of the flow when activated.

**Acceptance Scenarios**:

1. **Given** a shopper is on the Instructions screen, **When** the screen renders at a mobile viewport, **Then** spacing, typography, and component layout match the approved design.
2. **Given** a shopper is on the Instructions screen, **When** the screen renders at a desktop viewport, **Then** the layout adapts per the approved design (no mobile-only layout stretched full-width).
3. **Given** a shopper is on the Instructions screen, **When** they activate "Start Again", **Then** their current session progress is cleared and they are returned to the beginning of the flow.

---

### User Story 2 - Rich Text CMS Content Renders Correctly (Priority: P1)

A shopper reading instructional copy sees emphasis (e.g. bold text like "Departures area") rendered as styled text, not as literal markup characters, exactly as the content team authored it.

**Why this priority**: Raw markup visible on screen (e.g. `<strong>Departures area</strong>`) looks broken to shoppers and undermines confidence at the most critical step of the journey; it also blocks the content team's ability to use basic formatting as intended.

**Independent Test**: Can be fully tested by publishing CMS copy containing basic formatting (bold, italic, line breaks) and confirming it renders as styled text rather than visible tags on the Instructions screen.

**Acceptance Scenarios**:

1. **Given** CMS content includes an inline `<strong>` tag, **When** the Instructions screen renders that content, **Then** the emphasized text displays in bold with no visible tag characters.
2. **Given** CMS content includes unsupported or malformed markup, **When** the Instructions screen renders that content, **Then** the unsupported markup is stripped and the surrounding plain text still displays correctly (no broken layout, no script execution).

---

### User Story 3 - Images Display Consistently Across Devices (Priority: P2)

A shopper viewing images on the Instructions screen (customs-approval illustrations, reference images) sees them presented in a consistent frame that fills the available width on mobile and does not exceed a sensible maximum size on desktop, matching the approved design.

**Why this priority**: Inconsistent image sizing looks unpolished and can make reference images (e.g. "see customs location") too small to be useful, or too large and disruptive on desktop.

**Independent Test**: Can be fully tested by viewing a step with an image on a narrow mobile viewport and a wide desktop viewport and confirming the image is contained in the overlay/frame at the correct size in both cases.

**Acceptance Scenarios**:

1. **Given** a customs-approval step has an image, **When** viewed on a mobile viewport, **Then** the image overlay fills the available screen width.
2. **Given** a customs-approval step has an image, **When** viewed on a desktop viewport, **Then** the image does not exceed its maximum design size and remains centered/contained within its overlay.

---

### User Story 4 - Animation Failures Don't Break Layout (Priority: P2)

A shopper viewing a step with a Lottie animation that fails to load sees a neutral, stylish placeholder box in the animation's place, preserving the screen's layout and spacing.

**Why this priority**: Without a placeholder, a failed animation can collapse or shift the layout, which looks broken and can obscure other instructional content.

**Independent Test**: Can be fully tested by simulating an animation load failure for a step and confirming a placeholder box of the expected size/style appears instead, with no layout shift.

**Acceptance Scenarios**:

1. **Given** a step's Lottie animation fails to load, **When** the Instructions screen renders that step, **Then** a grey placeholder box of the same dimensions as the intended animation is shown instead.
2. **Given** a step's Lottie animation fails to load and no fallback image is configured, **When** the Instructions screen renders that step, **Then** the placeholder box still displays (never a blank gap or console-visible broken element).

---

### User Story 5 - Content Team Uses Compact .lottie Animation Files (Priority: P2)

A content team member can attach a `.lottie` animation file (a compact, bundled animation package) to a customs-approval step, and shoppers see it play identically to animations authored in the app's existing animation format.

**Why this priority**: `.lottie` files are smaller and are the default export format for the content team's animation tooling, reducing asset size and authoring friction — but it is not blocking the higher-priority visual and content-rendering fixes above.

**Independent Test**: Can be fully tested by attaching a `.lottie` file to a step's animation field and confirming it plays automatically and loops on the Instructions screen exactly as an existing animation would, including falling back to the placeholder/fallback image if it fails to load.

**Acceptance Scenarios**:

1. **Given** a step's animation is authored as a `.lottie` file, **When** the Instructions screen renders that step, **Then** the animation plays automatically and loops, matching the visual behavior of existing animations.
2. **Given** a step's animation is authored as a `.lottie` file and fails to load, **When** the Instructions screen renders that step, **Then** the same fallback/placeholder behavior defined in User Story 4 applies.
3. **Given** a step's animation is authored in the app's existing (pre-`.lottie`) animation format, **When** the Instructions screen renders that step, **Then** it continues to play exactly as it does today (no regression for existing content).

---

### User Story 6 - Automated Regression Coverage Across Screens (Priority: P3)

An engineer or reviewer can run an automated test suite that verifies each screen's key functionality and layout against its design, catching regressions before they reach shoppers.

**Why this priority**: Manual design review doesn't scale and this set of fixes is exactly the kind of regression (styling drift, unrendered content, broken animations) that automated checks should catch going forward.

**Independent Test**: Can be fully tested by running the test suite and confirming it exercises each screen's primary interactions and fails when a known regression (e.g. unrendered HTML, missing Start Again action) is reintroduced.

**Acceptance Scenarios**:

1. **Given** the automated test suite, **When** it is run against the current build, **Then** it exercises the primary flow across all shopper-facing screens and passes.
2. **Given** a regression is deliberately introduced into a covered screen, **When** the test suite is run, **Then** at least one test fails, clearly identifying the affected screen.

### Edge Cases

- CMS content with a mix of supported and unsupported HTML tags: resolved by FR-004 — unsupported tags are stripped, surrounding plain text (and supported tags) still renders correctly.
- "Start Again" activated mid-way through a multi-step customs-approval carousel: resolved by FR-002 — behavior is identical regardless of carousel position.
- Layout at intermediate (tablet) viewport widths between the mobile and desktop breakpoints: resolved by FR-001 — the mobile layout persists until the desktop breakpoint is reached; there is no separate tablet treatment.
- A `.lottie` file that is malformed or contains more than one bundled animation: resolved by FR-007a — treated as a load failure, following the same fallback cascade as any other animation failure.
- Transition period where some steps use the existing animation format and others use `.lottie`: resolved by FR-007a/FR-007b — format is inferred per-step from the file extension, so both formats are supported side by side with no migration required.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Instructions screen MUST render layout, spacing, and typography matching the approved design (Figma node `18587:13609`) at both mobile and desktop viewport widths, with exact pixel values sourced from that Figma frame at implementation time (per constitution UI Rules) rather than approximated. Below the desktop breakpoint, the mobile layout applies unchanged — there is no separate intermediate/tablet treatment (clarified 2026-07-18).
- **FR-002**: The Instructions screen MUST provide a visible "Start Again" action (placement/styling per Figma node `18587:13609`) that, when activated, clears the shopper's current session progress — i.e. resets the shared flow state store and its `sessionStorage`-persisted data — and returns them to the start of the flow. This behavior MUST be identical regardless of which customs-approval carousel step the shopper is currently viewing when they activate it (clarified 2026-07-18).
- **FR-003**: The system MUST render the following rich-text formatting tags authored in CMS content as styled text rather than visible markup characters: `<strong>`, `<b>` (bold), `<em>`, `<i>` (italic), and `<br>` (line break). No other formatting is required.
- **FR-004**: The system MUST sanitize CMS-authored HTML content, exactly once, before it reaches any point where it could be rendered unsafely: only the FR-003 tag allow-list is permitted, with zero attributes retained on any tag (including `style`, `class`, and any event-handler attribute); every other tag (including `<script>`, `<iframe>`, and any tag capable of executing script) MUST be stripped entirely — including its contents, for `<script>`/`<style>`/`<iframe>` — while preserving surrounding plain text so the rest of the field still displays correctly.
- **FR-005**: Images shown on the Instructions screen (step illustrations and reference images) MUST be presented within a bounded overlay/frame that fills the full viewport width and height on mobile viewports (edge-to-edge, per design; clarified 2026-07-18), maintaining the image's aspect ratio without distortion. This applies uniformly to both customs-approval step illustrations and reference images.
- **FR-006**: Images shown on the Instructions screen MUST NOT exceed a defined maximum display size on desktop viewports (per Figma node `18587:13776`, sourced at implementation time), remaining contained, centered, and undistorted within their overlay. This applies uniformly to both customs-approval step illustrations and reference images.
- **FR-007**: When a step's animation fails to load or is unavailable, the system MUST display a neutral placeholder box matching the animation's intended width/height, preserving the screen's overall layout with no layout shift (CLS-neutral). The failure cascade is: animation load failure → attempt configured fallback image → if that also fails or none is configured, show the placeholder box (terminal state). The placeholder's visual style (color, corner treatment) MUST use existing design-system neutral/surface tokens and radius conventions rather than new arbitrary values, since no dedicated design exists for it (clarified 2026-07-18).
- **FR-007a**: The system MUST accept `.lottie` animation files as a supported format for customs-approval step animations, alongside the app's existing animation format, with no difference in autoplay, looping, or fallback/placeholder handling from the shopper's perspective. Format MUST be inferred from the animation file's extension (`.lottie` vs. the existing format), requiring no new content-schema field. A malformed `.lottie` file, or one containing more than one bundled animation, MUST be treated as a load failure and follow the same fallback cascade defined in FR-007 (clarified 2026-07-18).
- **FR-007b**: The system MUST continue to support content already authored in the existing animation format without requiring content-team rework, including during any transition period where some steps use the existing format and others use `.lottie` side by side.
- **FR-007c**: When a reference/step image (not an animation) fails to load, the system MUST display the same generic grey placeholder box treatment defined in FR-007, matching the image's intended dimensions and preserving the screen's overall layout with no layout shift, following the same fallback-then-placeholder cascade (skipping the animation-load step).
- **FR-008**: The system MUST resolve the two identified accessibility warnings on the language selection component's dialog-close click handler (`a11y-click-events-have-key-events`, `a11y-no-noninteractive-element-interactions`) such that the element remains keyboard-operable — i.e. focus is trapped within it and it can be dismissed via the Escape key — either through native element semantics or an explicit keyboard handler, with the reasoning documented inline where a lint exception is used.
- **FR-009**: The system MUST remove the two identified dead/unused code warnings (the `LanguageSheet` unused `[dir='rtl']` CSS selector; the `InstructionsScreen` unused `countryCode` export property) without changing observable behavior, verified by the existing automated test suite continuing to pass unchanged.
- **FR-010**: Running the project's standard build/typecheck command MUST produce no TypeScript errors related to missing `node` type definitions.
- **FR-011**: The project MUST include automated end-to-end tests, one spec file per shopper-facing screen (Welcome/Language selection, Country of Purchase, Trip Details, Instructions), each combining functional assertions (interactions, rendered content) with screenshot-based visual comparisons at a mobile viewport (375×812) and a desktop viewport (1440×900), using the test framework's default screenshot-comparison tolerance (no project-specific numeric threshold). At minimum, this suite MUST assert: sanitized rich text renders as styled text (not literal tags); the Instructions carousel navigates between steps; "Start Again" clears session state and navigates to the flow's start; a simulated animation-load failure renders the placeholder box at the correct dimensions with no layout shift; and a step/reference image's rendered bounds stay within its overlay container (no overflow) at both viewports.

### Key Entities

- **Instructions Screen Content**: The heading, body copy, and rich-text formatting shown to a shopper; may originate from CMS-managed routing-outcome content or customs-approval step content.
- **Customs Approval Step**: A single step in the carousel shown on the Instructions screen, including optional animation, fallback image, and reference image.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Shoppers viewing the Instructions screen on mobile and desktop see a layout matching the approved design, with zero visible raw markup characters in any rendered copy.
- **SC-002**: 100% of images on the Instructions screen display within their intended overlay bounds across mobile and desktop viewport widths, with no overflow or distortion.
- **SC-003**: When an animation fails to load, a shopper sees a placeholder box instead of a layout shift or blank gap, in 100% of tested failure scenarios.
- **SC-004**: The build produces zero of the four previously identified warnings (the two `LanguageSheet` accessibility warnings, the `LanguageSheet` unused CSS selector, and the `InstructionsScreen` unused `countryCode` export), plus zero TypeScript errors related to missing `node` type definitions.
- **SC-005**: Automated end-to-end tests cover the primary interaction of every shopper-facing screen, including screenshot-based visual comparisons at mobile and desktop viewports, and catch at least the following regressions if reintroduced: raw markup visible in rendered CMS content, an image overflowing its overlay bounds, an animation failure causing a layout shift instead of showing the placeholder box, and a missing/non-functional "Start Again" action.
- **SC-006**: Content authored as `.lottie` files plays back on the Instructions screen with no visible difference in behavior (playback, looping, fallback) from content authored in the existing animation format.

## Assumptions

- "Start Again" clears the shopper's in-progress session/trip data (the shared flow state store and its `sessionStorage`-persisted data, via the existing `resetFlowState()` helper) and returns them to the first screen of the flow (language or country selection), consistent with existing session-reset behavior elsewhere in the app.
- The safe rich-text subset for CMS content is exactly: bold (`<strong>`/`<b>`), italic (`<em>`/`<i>`), and line breaks (`<br>`); broader formatting (lists, links) is out of scope unless later requested.
- Today the app has no distinct desktop layout — only a centered, fixed-max-width mobile layout. This effort introduces the Instructions screen's first genuine desktop breakpoint/layout, sourced from Figma node `18587:13609`, rather than reusing a pre-existing responsive breakpoint system.
- Playwright is the existing end-to-end testing tool for this app (per current `tests/` setup) and new tests will be added to that same suite rather than a new framework.
- This work is a fix/polish pass on the Instructions screen and related components delivered under `012-web-triage-integrations`; no new routing outcomes or CMS content types are introduced. Adding `.lottie` as a supported animation *file format* (FR-007a) is a rendering/asset-format change, not a new content type — the `CustomsApprovalStep`/`RoutingOutcomeContent` content shapes are unchanged.
- Each `.lottie` file contains a single bundled animation (matching today's one-animation-per-step model); multi-animation `.lottie` bundles are out of scope and, per FR-007a, are treated as a load failure rather than rejected at authoring time.
- Both the existing animation format and `.lottie` will be supported side by side going forward; a wholesale migration of existing content to `.lottie` is not required by this effort.
