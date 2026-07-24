# Feature Specification: Web Triage App — Phase 2 Core Flow Screens

**Feature Branch**: `011-web-triage-core-screens`

**Created**: 2026-07-17

**Status**: Draft

**Input**: User description: "Web Triage App Phase 2 — Core Flow Screens: Start screen with Planet branding and language selection bottom sheet, country of purchase screen with EU-27 dropdown pre-filled from QR code country param, trip details screen with departure country smart defaults and cascading location dropdown and date picker, and decision logic with instructions page showing path-specific content (text/image/Lottie blocks). Entry from /form-scan/[country_code]. No backend API — all client state with Svelte stores. Mobile-first (360px viewport), WCAG 2.1 AA, RTL support for Arabic, 7+ languages."

## Clarifications

### Session 2026-07-17

- Q: FR-033 and Edge Cases say the date picker allows today through 5 months ahead, but the Trip Details entity description says 12 months ahead. Which is correct? → A: 12 months (today through 12 months ahead)
- Q: If a shopper manually sets departure country, then goes back and changes country of purchase, should departure country be overwritten again or preserved? → A: Preserve the shopper's manual choice; the smart default only applies while departure country has not yet been explicitly set by the shopper.
- Q: User Story 4 mentions an 'in-screen back control' but no FR requires one. Is a dedicated back button required, or is browser-back-only sufficient? → A: Require an explicit in-screen back button on each new screen (Country of Purchase, Trip Details, Instructions), in addition to browser back support.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Shopper Selects Country of Purchase (Priority: P1)

A shopper who has arrived at the welcome screen (delivered in Phase 1) taps "Start" and is taken to a "Country of Purchase" screen. The EU-27 country dropdown is pre-filled with the country code captured from the QR code URL, but the shopper can change it if they shopped somewhere else. Tapping "Continue" advances to Trip Details.

**Why this priority**: This is the first genuinely new screen in the flow and the entry point for every downstream screen. Without it, the "Start" button on the welcome screen remains a dead end and no other Phase 2 work can be demonstrated.

**Independent Test**: Can be fully tested by loading `/form-scan/es`, tapping "Start", verifying the dropdown shows Spain pre-selected, changing the selection, and confirming "Continue" carries the chosen value forward.

**Acceptance Scenarios**:

1. **Given** a shopper loaded the app via `/form-scan/es`, **When** they tap "Start" on the welcome screen, **Then** the Country of Purchase screen appears with "Spain" pre-selected in the dropdown.
2. **Given** the shopper is on the Country of Purchase screen, **When** they open the dropdown, **Then** all 27 EU member states are listed, each shown in the shopper's currently selected language.
3. **Given** the shopper changes the pre-filled selection to a different EU-27 country, **When** they tap "Continue", **Then** the newly selected country (not the QR-derived one) is carried forward as the country of purchase for decision logic and later screens.
4. **Given** the shopper has not yet made any change, **When** the screen first renders, **Then** "Continue" is already enabled because the pre-filled value counts as a valid selection.

---

### User Story 2 - Shopper Enters Trip Details (Priority: P1)

After selecting a country of purchase, the shopper reaches the Trip Details screen. It shows a departure country dropdown (defaulted to the country of purchase as a "smart default"), a departure location dropdown that updates its options based on the chosen departure country, and a date picker for the departure date. Tapping "Continue" advances to the decision-routed instructions screen.

**Why this priority**: Trip details (departure country, location, and date) are the inputs the decision logic needs. Without this screen, routing cannot be computed and the instructions screen cannot be reached.

**Independent Test**: Can be fully tested by reaching Trip Details, verifying the smart default, switching departure country and confirming the location list changes accordingly, picking a date, and confirming "Continue" is only enabled once all three fields are set.

**Acceptance Scenarios**:

1. **Given** the shopper selected "Spain" as country of purchase, **When** the Trip Details screen loads, **Then** the departure country dropdown defaults to "Spain".
2. **Given** the shopper changes the departure country to "France", **When** the departure location dropdown re-renders, **Then** it lists only placeholder locations belonging to France, and any previously selected location is cleared.
3. **Given** the shopper selects a departure country with no configured placeholder locations, **When** the location dropdown renders, **Then** it displays a disabled state with a "No locations available" message instead of an empty list.
4. **Given** the shopper opens the date picker, **When** they attempt to select a date earlier than today, **Then** past dates are disabled/unselectable.
5. **Given** the shopper has selected a departure country and location but not a date, **When** they view the "Continue" button, **Then** it remains disabled until a valid date is also chosen.

---

### User Story 3 - Shopper Sees Decision-Routed Instructions (Priority: P1)

Once trip details are complete, the shopper reaches the Instructions screen. The system silently computes whether their form needs to be sent to Planet (based on whether departure and purchase countries match, and whether the purchase country supports digital customs) and displays the appropriate path-specific content: a general "customs approval" step, followed by either "send your form to Planet" or "digital customs" instructions, each combining text, an image, and a Lottie animation placeholder.

**Why this priority**: This is the payoff of the entire flow — the reason the shopper went through the prior screens. It exercises the core business rule (Slice 6) that the rest of the phase supports.

**Independent Test**: Can be fully tested by driving trip details through all three routing combinations (matching digital country, matching non-digital country, mismatched countries) and confirming the correct instruction path renders each time.

**Acceptance Scenarios**:

1. **Given** the shopper's departure country differs from their country of purchase, **When** the Instructions screen loads, **Then** it displays the "send your form to Planet" instructions.
2. **Given** the shopper's departure country matches their country of purchase and that country is on the digital-customs list, **When** the Instructions screen loads, **Then** it displays the "digital customs" instructions.
3. **Given** the shopper's departure country matches their country of purchase but that country is NOT on the digital-customs list, **When** the Instructions screen loads, **Then** it displays the "send your form to Planet" instructions.
4. **Given** either instruction path is shown, **When** the screen renders, **Then** a generic "customs approval" content block appears first, followed by the path-specific block containing heading text, body text, a static image, and a Lottie animation area.
5. **Given** the shopper has `prefers-reduced-motion: reduce` set, **When** the path-specific block renders, **Then** the Lottie animation is replaced by its static fallback image and no motion plays.

---

### User Story 4 - Shopper Navigates Back Through the Flow (Priority: P2)

A shopper who has progressed through Country of Purchase and Trip Details wants to go back and change an earlier answer. Using either an in-screen back control or the browser back button, they return to a previous screen and find their previously entered values still selected, rather than a blank form.

**Why this priority**: Shoppers commonly make mistakes or change their mind mid-flow. Losing previously entered data on back-navigation would be frustrating, but this is a refinement of Slices 4-6 rather than a new capability, so it ranks below the core forward-flow stories.

**Independent Test**: Can be fully tested by completing Country of Purchase and Trip Details, navigating back one or two screens, and confirming all fields still show the shopper's prior selections.

**Acceptance Scenarios**:

1. **Given** the shopper set country of purchase to "France" and advanced to Trip Details, **When** they navigate back to Country of Purchase, **Then** "France" is still selected in the dropdown.
2. **Given** the shopper completed Trip Details and reached the Instructions screen, **When** they use the browser back button, **Then** they return to Trip Details with their previously chosen departure country, location, and date intact.
3. **Given** the shopper directly edits the URL to jump to a later screen without completing earlier required screens, **When** the app loads that route, **Then** the shopper is redirected to the earliest incomplete screen instead.

---

### Edge Cases

- What happens if a shopper reloads the browser mid-flow (e.g., on Trip Details)? Previously entered values for the current session are restored from client-side state rather than resetting to a blank form.
- What happens when the shopper picks a departure country whose placeholder location list is empty? A disabled dropdown with a "No locations available" message is shown (see US2 Scenario 3) instead of a silently empty list.
- What happens if the Lottie animation asset fails to load (network error)? The static fallback image for that content block is shown instead, and the layout does not shift or leave blank space.
- What happens if the shopper selects a departure date far in the future (e.g., more than a year away)? The date picker caps selectable dates to a reasonable window (today through 12 months ahead) to avoid nonsensical entries.
- What happens on the Instructions screen in RTL (Arabic) mode? Text blocks, image, and Lottie placeholder mirror horizontally consistent with the RTL handling already established in Phase 1.
- What happens if a shopper abandons the flow (closes the tab) mid-way and returns later via the same QR code? Per-session trip details (country of purchase, departure details) are not required to persist across visits; only the general language preference persists (per Phase 1). The shopper starts the flow again from the welcome screen.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-025**: System MUST replace the Phase 1 no-op "Start" button behavior with navigation to a new "Country of Purchase" screen.
- **FR-026**: The Country of Purchase screen MUST pre-fill its EU-27 country dropdown using the country code captured from the entry QR URL (`/form-scan/[country_code]`), while still allowing the shopper to select any other EU-27 country from the same set defined in Phase 1 (FR-011).
- **FR-027**: Dropdown options on the Country of Purchase screen MUST display country names localized to the shopper's currently selected language.
- **FR-028**: The "Continue" control on the Country of Purchase screen MUST be enabled whenever a valid EU-27 country is selected (satisfied immediately by the pre-fill) and MUST carry the selected value forward as the "country of purchase" for use in later screens and decision logic.
- **FR-029**: System MUST present a "Trip Details" screen after Country of Purchase, containing: a departure country dropdown (EU-27 set), a departure location dropdown, and a date picker for departure date.
- **FR-030**: The departure country dropdown MUST default ("smart default") to the previously selected country of purchase only while the shopper has not yet explicitly chosen a departure country; once the shopper has made an explicit selection, subsequent changes to country of purchase MUST NOT overwrite that manual choice. (Geolocation-based smart defaults are out of scope for this phase — see Assumptions.)
- **FR-031**: The departure location dropdown MUST show only locations associated with the currently selected departure country, sourced from a hardcoded placeholder list of locations per country. Changing the departure country MUST clear any previously selected departure location.
- **FR-032**: If the selected departure country has no configured placeholder locations, the departure location control MUST render in a disabled state with a "No locations available" message rather than an empty dropdown.
- **FR-033**: The date picker MUST restrict selectable departure dates to a window from today through 12 months in the future; dates outside this window MUST NOT be selectable.
- **FR-034**: The "Continue" control on the Trip Details screen MUST remain disabled until departure country, departure location, and departure date all have valid values.
- **FR-035**: System MUST present an "Instructions" screen after Trip Details that computes a routing decision using: (a) IF departure country ≠ country of purchase → route to "send form to Planet" instructions; (b) ELSE IF country of purchase is not in the digital-customs countries list → route to "send form to Planet" instructions; (c) ELSE → route to "digital customs" instructions.
- **FR-036**: The digital-customs countries list MUST be a static, hardcoded constant for this phase (see Assumptions for the placeholder membership); it is not sourced from a backend or CMS.
- **FR-037**: The Instructions screen MUST render a generic "customs approval" content block first, followed by the path-specific block (from FR-035) containing a heading, body text, a static image, and a Lottie animation area — all using placeholder content for this phase.
- **FR-038**: The Lottie animation area MUST reserve its layout space in advance (no content jump when the animation loads) and MUST show a static fallback image instead of animating when `prefers-reduced-motion: reduce` is set or when the animation asset fails to load.
- **FR-039**: System MUST retain the shopper's selections (country of purchase, departure country, departure location, departure date) in client-side state (Svelte stores) for the duration of the browser session, so that back-navigation (in-app control or browser back button) and same-session reloads restore previously entered values instead of showing blank fields.
- **FR-039a**: Each new screen (Country of Purchase, Trip Details, Instructions) MUST include an explicit in-screen back button/control that navigates to the previous screen in the flow, in addition to supporting the browser back button.
- **FR-040**: If a shopper navigates directly to a screen later in the flow without having completed the required earlier screens in the current session, System MUST redirect them to the earliest incomplete screen.
- **FR-041**: All new screens introduced in this phase (Country of Purchase, Trip Details, Instructions) MUST reuse the Phase 1 infrastructure for translations (7 supported languages, English fallback), WCAG 2.1 AA accessibility (semantic landmarks, keyboard navigation, 44×44 minimum touch targets, screen-reader labels), mobile-first responsive layout (360px primary, fluid 320–600px), and RTL mirroring for Arabic.
- **FR-042**: All new UI text introduced in this phase (headings, labels, button text, placeholder instruction content) MUST be sourced from translation modules following the existing dot-notation key convention, with entries provided for all 7 supported languages.
- **FR-043**: The date picker, and all dropdown controls introduced in this phase, MUST be fully operable via keyboard alone and expose accessible names/labels to screen readers.

### Key Entities

- **Country of Purchase**: The EU-27 country where the shopper made their purchase. Initially defaulted from the QR code URL parameter; changeable by the shopper on the Country of Purchase screen. Reused as an input to the routing decision and as the smart default for departure country (only until the shopper explicitly chooses a departure country, after which the manual choice is preserved).
- **Trip Details**: The shopper's departure information for this visit, composed of a departure country (EU-27), a departure location (dependent on departure country), and a departure date (bounded to today through 12 months ahead).
- **Departure Location**: A placeholder location record associated with exactly one EU-27 country, used to populate the cascading location dropdown. Hardcoded for this phase; replaced by CMS-managed data in a later phase.
- **Digital-Customs Countries List**: A static set of EU-27 country codes considered to have digital customs integration, used by the routing decision. Hardcoded placeholder for this phase.
- **Routing Decision**: A computed value ("send form to Planet" or "digital customs") derived from comparing country of purchase, departure country, and digital-customs membership. Not persisted — recomputed whenever the Instructions screen is reached.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-009**: A shopper can go from tapping "Start" on the welcome screen to seeing the Instructions screen by completing exactly three screens (Country of Purchase, Trip Details, Instructions) with no dead ends or unexplained blocking states.
- **SC-010**: The routing decision produces the correct instruction path for all three logical combinations (matching digital country, matching non-digital country, mismatched countries), verified by automated tests exercising each combination.
- **SC-011**: Changing the departure country on Trip Details always results in a location dropdown containing only locations valid for that country, with zero instances of stale/mismatched locations remaining selectable.
- **SC-012**: Shoppers who navigate backward through the flow (in-app control or browser back button) see 100% of their previously entered values restored, with no blank or reset fields.
- **SC-013**: All three new screens pass WCAG 2.1 Level AA automated accessibility checks (axe-core) with zero violations, consistent with the Phase 1 standard.
- **SC-014**: All three new screens render without layout breakage or overflow across the 320–600px fluid viewport range (spot-checked at 320px, 360px, and 600px), and correctly mirror layout in RTL mode for Arabic.
- **SC-015**: 100% of newly introduced UI-visible text (across all three new screens) is sourced from translation modules with entries present in all 7 supported languages — verified by a translation-key coverage check.

## Assumptions

- Slice 3 (Start Screen + Language Selection: welcome layout, Planet branding, bottom-sheet language overlay, pre-select from browser) was already delivered as part of Phase 1 (`010-web-triage-app`). This phase's contribution to that slice is limited to wiring the "Start" button to navigate into the new Country of Purchase screen (FR-025); the welcome screen and language bottom sheet themselves are not re-specified here.
- Geolocation-based "smart defaults" for departure country (Vercel edge IP geolocation, browser Geolocation API) are Phase 3 work (Slice 7). For this phase, the only smart default is pre-filling departure country from the previously selected country of purchase.
- Departure locations are a hardcoded placeholder list scoped to a handful of EU-27 countries, sufficient to demonstrate the cascading dropdown behavior. Full location data arrives via Keystatic CMS in Phase 3 (Slice 8).
- The generic "customs approval" content block (Instructions screen, Step 1) uses placeholder text common to all locations in this phase; per-location content is deferred to the Phase 3 CMS integration.
- The digital-customs countries list is a static placeholder containing a small set of countries (e.g., Spain) sufficient to exercise both branches of the routing decision in testing. The authoritative business-defined list is out of scope for this phase and will be confirmed before the Phase 3 CMS migration.
- No backend API is introduced in this phase; all trip details, country selections, and the computed routing decision live in client-side Svelte stores, consistent with the Phase 1 architecture decision.
- Keystatic CMS (Slice 8) and PostHog analytics (Slice 9) remain out of scope for this phase.
- Session-scoped flow state (country of purchase, trip details) does not need to persist across separate browser sessions/visits — only the shopper's language preference (established in Phase 1) persists long-term. Re-scanning the QR code after closing the tab restarts the flow from the welcome screen.
- Lottie animation assets themselves (final art) are not required for this phase; a placeholder/sample animation and static fallback image are sufficient to validate the layout and reduced-motion behavior.
