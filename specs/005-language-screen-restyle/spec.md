# Feature Specification: Language Selection Screen Visual Restyle

**Feature Branch**: `005-language-screen-restyle`  
**Created**: 2026-05-23  
**Status**: Draft  
**Input**: User description: "Update the visual design of the existing language-selection screen which uses the components LanguageGrid.svelte and LanguageButton.svelte. This screen is already built and working — this is a RESTYLE ONLY. Scope subsequently expanded: apply the same Figma design tokens project-wide across all pages and components."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visually Updated Language Screen (Priority: P1)

A shopper lands on the language selection screen and immediately sees a polished, refined visual presentation: clean Inter typography, a near-black-on-white colour scheme drawn from the Figma design, and consistent spacing that gives the screen a premium, brand-aligned feel.

**Why this priority**: The language selection screen is the first interaction a user has with the application. Visual quality here sets expectations for the entire experience.

**Independent Test**: Open the language selection screen in a browser, compare side-by-side with the Figma reference frame, and confirm typography, colours, spacing, and border-radius match the design.

**Acceptance Scenarios**:

1. **Given** the language selection screen loads, **When** a designer views it alongside the Figma frame, **Then** colours, typeface, font weights, spacing, and corner radii are visually consistent with the Figma reference.
2. **Given** the screen loads, **When** a user hovers over a language button, **Then** the button transitions to the correct Figma-specified hover state (colours invert or shift per design).
3. **Given** the screen loads, **When** a user focuses a button via keyboard, **Then** the focus ring matches the Figma-specified focus style.

---

### User Story 2 - Responsive Layout Preserved (Priority: P2)

A shopper on a mobile device (narrow viewport) sees the language buttons arranged in a 2-column grid; on a wider screen they see 4 columns — exactly as before, but with the updated visual style applied consistently across all breakpoints.

**Why this priority**: Regression in responsive behaviour would break the experience for the majority of mobile users.

**Independent Test**: Resize the browser from 320 px to 1440 px and confirm the grid reflows at the existing breakpoint with updated styles intact.

**Acceptance Scenarios**:

1. **Given** a viewport narrower than 480 px, **When** the screen renders, **Then** language buttons appear in a 2-column grid with the new visual style.
2. **Given** a viewport of 480 px or wider, **When** the screen renders, **Then** language buttons appear in a 4-column grid with the new visual style.

---

### User Story 3 - RTL Languages Render Correctly (Priority: P3)

A shopper selecting a right-to-left language (e.g., Arabic, Hebrew) sees text and layout correctly mirrored, with no visual regression introduced by the restyle.

**Why this priority**: RTL correctness is a functional requirement for supported languages; the restyle must not break it.

**Independent Test**: Select an RTL language button and confirm the layout, text alignment, and toggle chevron direction are correct with the new styles applied.

**Acceptance Scenarios**:

1. **Given** an RTL language button is present, **When** the screen renders, **Then** button text is right-aligned and the layout flows correctly from right to left.
2. **Given** the "Show more languages" toggle is visible in an RTL context, **When** the screen renders, **Then** the chevron icon appears on the correct (mirrored) side.

---

### Edge Cases

- What happens if the Inter web font fails to load? The system sans-serif fallback in the font stack should produce an acceptable, unstyled fallback.
- What happens if a new language with an unusually long label is added? Button text should wrap gracefully within the updated layout.
- What happens if a user has OS-level high-contrast mode enabled? The restyle should not override system accessibility overrides.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: All pages and components across the frontend MUST display the Inter typeface as the primary font family, with a system sans-serif fallback, as specified in the Figma design.
- **FR-002**: All existing CSS custom property values in `tokens.css` MUST be replaced with Figma-mapped equivalents. Tokens with no Figma counterpart (e.g., `--color-grey-400`, `--color-grey-700`, `--radius-sm`, `--radius-lg`, `--transition-fast`, `--transition-base`) MUST be removed from `tokens.css`. Note: `--color-border` is **retained** — `Mui/primary/_state/outlinedBorder` is its Figma counterpart; only its value changes. No parallel or legacy token set is to be retained.
- **FR-003**: Language buttons MUST reflect the Figma-specified visual properties: border colour, background colour, text colour, corner radius, and padding.
- **FR-004**: Button hover and focus-visible states MUST match the Figma-specified interactive styles.
- **FR-005**: Typography — font size and line-height — for all text elements across all pages and components MUST be updated to reference the Figma-specified token values. Font weight is applied inline (`font-weight: 400` or `500`) per research.md Decision 5; `--font-weight-*` tokens are out of scope for this restyle.
- **FR-006**: All existing responsive behaviour (2-column on mobile, 4-column on wider viewports on the language screen) MUST be preserved after the restyle.
- **FR-007**: RTL language layout MUST remain visually correct after the restyle; no structural or logic changes to RTL handling are permitted.
- **FR-008**: Component logic, props, event handlers, routing, state management, or the expand/collapse behaviour MUST NOT be changed; only styles and markup structure (where required to achieve the design) may be modified.
- **FR-009**: All updated style values across every modified component MUST reference CSS custom properties defined in `tokens.css`; no hard-coded colour, spacing, radius, or typography values are permitted in any component `<style>` block.
- **FR-010**: All existing automated tests MUST continue to pass without modification.
- **FR-011**: Any component `<style>` block that references a removed orphaned token MUST be updated to reference the appropriate Figma-mapped replacement token; no dangling custom property references are permitted after the restyle.
- **FR-012**: The Inter typeface MUST be loaded via a Google Fonts CDN `@import` rule added at the top of `app.css`; no changes to `app.html`, `+layout.svelte`, or `package.json` are required for font loading.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001a**: A designer reviewing the rendered language selection screen against the Figma reference frame confirms visual parity (colours, typeface, font weights, spacing, radii, interactive states) within a single review session with no unresolved discrepancies.
- **SC-001b**: For all other pages and components (non-language-selection screens), correctness is verified by a token audit confirming that every `<style>` block in every modified file references only CSS custom properties from `tokens.css` and contains no orphaned or hard-coded values.
- **SC-002**: All existing automated tests (unit and integration) pass without any test file modifications after the restyle is applied.
- **SC-003**: The screen renders correctly and the grid reflows at the correct breakpoint across viewport widths from 320 px to 1440 px.
- **SC-004**: RTL language buttons and the "Show more" toggle render without visual regression on an RTL-configured viewport.
- **SC-005**: No hard-coded colour, spacing, radius, or typography values remain in any modified component's `<style>` block — 100% of values reference `tokens.css` custom properties.

## Clarifications

### Session 2026-05-23

- Q: For non-language-screen components, does the single Figma selection provide the design system tokens that apply project-wide, or are there separate Figma frames per screen? → A: Same Figma tokens apply project-wide — no per-screen Figma target needed.
- Q: Which Svelte files are in restyle scope — language screen only, feature components, or all 15 files including design-system primitives? → A: All 15 Svelte files project-wide (routes, all feature components, and design-system primitives Button.svelte and Card.svelte).
- Q: Should `tokens.css` values be fully replaced with Figma-mapped equivalents (all components update automatically) or augmented alongside existing tokens (opt-in per component)? → A: Full replacement — overwrite all existing token values with Figma-mapped equivalents; all components consuming those tokens update automatically.

### Session 2026-05-23 (continued)

- Q: What happens to `tokens.css` properties with no Figma counterpart (e.g., `--color-grey-400`, `--color-grey-700`, `--color-border`, `--radius-sm`, `--radius-lg`, `--transition-fast`, `--transition-base`)? → A: Remove all orphaned tokens; update every component referencing them to use the new Figma-mapped tokens instead.
- Q: How is Inter loaded project-wide — `@import` in `app.css`, `<link>` in `app.html`, self-hosted `@font-face`, or npm fontsource? → A: `@import` rule at the top of `app.css` pointing to Google Fonts CDN.
- Q: How is visual correctness verified for non-language-selection screens that have no Figma frame — browser inspection, token audit, or automated CSS check? → A: Token audit — confirm all component `<style>` blocks reference only `tokens.css` custom properties; no per-screen Figma comparison required for non-LS screens.

## Assumptions

- Inter is loaded via a Google Fonts CDN `@import` at the top of `app.css`; a system sans-serif fallback stack in `--font-family` handles font-load failures gracefully.
- `tokens.css` is the single, authoritative source of design tokens for the frontend. All existing token values are fully replaced with Figma-mapped equivalents; no augmentation approach (keeping old values alongside new ones) is used.
- The Figma design tokens (Inter, near-black `#18181b`, white `#ffffff`, surface `#fafafa`, 8 px spacing unit, and associated typography scale) apply uniformly as a design system across **all** frontend pages and components; no per-screen Figma frame is required beyond the reference node already captured.
- The Figma selection (node "PP", 14407:18427) represents the complete and approved visual target; no additional design review cycles are required before implementation.
- Figma spacing primitives map as follows: `0` → 0 px, `1` → 8 px (consistent with the existing `--space-*` token scale).
- The expand/collapse "Show more languages" behaviour and the "Show fewer / Show more" toggle text are out of scope for any change.
- No new third-party CSS libraries or utility frameworks are to be introduced; the stack remains Svelte scoped styles with CSS custom properties.
