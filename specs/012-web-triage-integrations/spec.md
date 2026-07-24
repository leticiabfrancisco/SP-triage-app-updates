# Feature Specification: Web Triage App — Phase 3 Infrastructure Integrations

**Feature Branch**: `012-web-triage-integrations`

**Created**: 2026-07-17

**Status**: Draft

**Input**: User description: "Web Triage App Phase 3 — Infrastructure Integrations: real geolocation-based smart default for departure country (server-side edge IP lookup with browser-based fallback), replacing hardcoded placeholder content (departure locations and instructions) with content managed through a content management system so non-technical staff can edit it, and product analytics that record where shoppers drop off across the flow. All three integrations build on the Country of Purchase, Trip Details, and Instructions screens delivered in Phase 2 and can be delivered independently of one another."

## Clarifications

### Session 2026-07-17

- Q: Given this app targets EU shoppers and adds product-analytics (PostHog) and server-side IP geolocation, does the flow need explicit shopper consent (e.g., a cookie/tracking consent banner) before any analytics event fires? → A: No consent banner needed — analytics must run anonymous/cookie-less (no persistent visitor ID, no IP retention); may be revisited in a future iteration.
- Q: FR-047 says published content changes must be visible "within a short, bounded time" while SC-016 separately quantifies this as 5 minutes. Should FR-047 explicitly state the same bound? → A: Yes — FR-047 now states "within 5 minutes", matching SC-016.

### Session 2026-07-17 (content-model alignment with real-world CMS data)

Cross-referenced against `concierge.json` (the real content shape used by the existing Planet CMS for airport/departure-location instructions) and the Figma "Shopper Portal" Instructions designs (file `keKc1ANEdJPjyeAZI0B7oS`, nodes 18587:13609 and 18587:13938).

- Q: Should departure location names be translated per-language (as originally modeled) or match `concierge.json`'s single untranslated name? → A: Single untranslated name string — airport/station names are proper nouns shown identically across all UI languages (matches real-world tax-free app convention and `concierge.json`).
- Q: Should the departure location list be seeded from placeholder data or `concierge.json`'s real airport/location ids? → A: Sourced from `concierge.json`'s real ids/names, and expanded to support non-airport types (train station, cruise port, "Other", "Dropboxes") and cross-border locations grouped under a bordering EU-27 country's dropdown (e.g. Swiss train stations listed under France) — the display-country grouping is independent of the location's own real-world country.
- Q: Should Instructions content be one shared block per routing outcome, or vary per departure location (as `concierge.json`'s per-airport steps do)? → A: Hybrid — Step 1 ("Customs Approval") is specific to the shopper's selected departure location and rendered as a horizontal carousel of CMS-configurable sub-steps (heading, description, animation/image, optional "See Customs location" reference image); most locations have one sub-step, locations with distinct before-security/after-security customs points have two. Step 2 ("Final Action") is shared per routing outcome (not per-location), per the existing routing decision (FR-035/011-web-triage-core-screens).
- Q: Does the Step 2 "digital customs" outcome require the shopper to send anything to Planet? → A: No — per updated business logic, when `departureCountry == countryOfPurchase` AND `countryOfPurchase` is digital-customs-enabled, the shopper keeps the paper form and completes their refund via the external Shopper Portal ("keep the form", no mailing). This matches the existing `digital-customs` routing outcome from FR-035 — only its shopper-facing copy/action changes, not the routing logic itself.
- Q: Should the Figma design's "Upload stamped form" button (self-service upload for the send-to-planet outcome) be built now? → A: No — deferred to a future phase. For this phase, the send-to-planet outcome renders plain instructional copy (mail the stamped form to Planet) with no functional upload button.
- Q: Should the `country_specific_flow` alternate-steps override seen in `concierge.json` for some locations (e.g. Schiphol, Prague) be modeled now? → A: No — deferred to a future phase; only each location's default steps are modeled in this phase.

## User Scenarios & Testing *(mandatory)*

<!--
  IMPORTANT: User stories should be PRIORITIZED as user journeys ordered by importance.
  Each user story/journey must be INDEPENDENTLY TESTABLE - meaning if you implement just ONE of them,
  you should still have a viable MVP (Minimum Viable Product) that delivers value.

  Assign priorities (P1, P2, P3, etc.) to each story, where P1 is the most critical.
  Think of each story as a standalone slice of functionality that can be:
  - Developed independently
  - Tested independently
  - Deployed independently
  - Demonstrated to users independently
-->

### User Story 1 - Content Team Manages Locations & Instructions Without a Developer (Priority: P1)

A member of the content/operations team needs to add a newly supported departure location, correct a translation, or update the customs-approval instructions for a country — without asking an engineer to change code and redeploy. They sign in to a content management admin, edit the relevant entry, publish it, and the change appears on the live Web Triage App within minutes.

**Why this priority**: Phase 2 shipped with hardcoded placeholder locations and instruction text; the app cannot go to production with real coverage until non-technical staff can maintain this content themselves. This unblocks every other content-dependent activity (adding countries, updating legal/customs text, correcting translations) and has the most direct business impact of the three integrations.

**Independent Test**: Can be fully tested by editing a departure location or an instructions block in the content admin, publishing the change, and confirming — without any code change or redeploy — that the updated content appears on the Trip Details or Instructions screen for a shopper starting a new session.

**Acceptance Scenarios**:

1. **Given** a content editor is signed in to the content admin, **When** they add a new departure location for an EU-27 country, **Then** that location appears as a selectable option in the departure location dropdown for shoppers on the Trip Details screen after publishing.
2. **Given** a content editor edits the "customs approval" instructions text or the path-specific instructions text for a country, **When** they publish the change, **Then** the updated text (not the Phase 2 placeholder) is shown on the Instructions screen the next time a shopper reaches it.
3. **Given** a content editor removes or unpublishes a departure location, **When** a shopper opens the departure location dropdown for that country afterward, **Then** the removed location is no longer offered as an option.
4. **Given** the content management system is temporarily unreachable, **When** a shopper reaches the Trip Details or Instructions screen, **Then** the system falls back to the most recently published content (or a clear, non-blocking fallback) rather than showing a broken or empty screen.

---

### User Story 2 - Shopper Gets an Accurate Departure Country Without Guessing (Priority: P2)

A shopper reaches the Trip Details screen. Instead of the departure country only ever defaulting to whatever country of purchase they picked, the app uses their real approximate location (detected automatically, with the shopper's device permission where required) to pre-fill the departure country more accurately — for example, a shopper who bought goods in Spain but is actually departing from France sees France pre-filled instead of having to change it manually.

**Why this priority**: This is a UX refinement on top of the smart default Phase 2 already ships (defaulting to country of purchase), reducing a small amount of friction for shoppers whose departure country differs from their purchase country. It is valuable but not blocking — the Phase 2 fallback default already produces a usable, always-available result, so this ranks below unblocking real content.

**Independent Test**: Can be fully tested by simulating a shopper request/browser originating from a specific EU country and confirming the Trip Details screen pre-fills that country as departure country (when the shopper has not already made an explicit choice), and by denying/blocking location detection and confirming the Phase 2 fallback (country of purchase) is used instead without any error shown to the shopper.

**Acceptance Scenarios**:

1. **Given** a shopper's network location can be determined to be within the EU on the server side, **When** they reach the Trip Details screen for the first time in a session, **Then** the departure country is pre-filled using that detected country instead of the country of purchase, provided the shopper has not yet made an explicit departure country selection.
2. **Given** server-side location detection does not yield a usable EU country (e.g., non-EU network location, detection unavailable), **When** the Trip Details screen loads, **Then** the app attempts device-based location detection as a fallback, using it only if the shopper grants permission.
3. **Given** neither server-side nor device-based location detection produces a usable result, **When** the Trip Details screen loads, **Then** the departure country falls back to the Phase 2 behavior (defaulting to country of purchase) with no error or blocking prompt shown to the shopper.
4. **Given** a shopper has already explicitly chosen a departure country in the current session, **When** they revisit the Trip Details screen, **Then** their explicit choice is preserved and none of the location-detection defaults override it (consistent with the existing Phase 2 rule).
5. **Given** a shopper declines a device location permission prompt, **When** the prompt is dismissed, **Then** the flow continues immediately using the next available fallback without repeating the prompt or blocking progress.

---

### User Story 3 - Product Team Sees Where Shoppers Drop Off (Priority: P3)

A member of the product team wants to understand how shoppers move through the Web Triage App: how many reach each screen, where they abandon the flow, and how the routing decision (digital customs vs. send-to-Planet) splits across real usage. They open an analytics dashboard and see funnel and drop-off data for the flow, broken down by screen and by key choices (country of purchase, routing outcome).

**Why this priority**: This is an internal observability capability with no direct effect on what shoppers see or experience. It is valuable for informing future prioritization but does not block shopper-facing functionality, so it ranks last among the three integrations.

**Independent Test**: Can be fully tested by stepping through the flow (welcome → country of purchase → trip details → instructions, including at least one abandoned session that stops partway) and confirming corresponding events appear in the analytics dashboard with the expected screen names, timing, and choice data, without needing either of the other two integrations in place.

**Acceptance Scenarios**:

1. **Given** a shopper completes the entire flow from welcome screen to Instructions, **When** the product team views the analytics dashboard, **Then** a completed-funnel event trail is visible showing each screen the shopper passed through in order.
2. **Given** a shopper starts the flow but closes the tab or abandons it before reaching Instructions, **When** the product team views the analytics dashboard, **Then** the drop-off point (the last screen reached) is visible and attributable to that session.
3. **Given** multiple shoppers complete the flow with different routing outcomes, **When** the product team views the analytics dashboard, **Then** they can see the proportion of sessions routed to "digital customs" versus "send form to Planet".
4. **Given** analytics collection fails or the analytics service is unreachable, **When** a shopper proceeds through the flow, **Then** the shopper experience is unaffected (no visible delay, error, or blocked navigation).

---

### Edge Cases

- What happens when a content editor publishes a departure location for a country the shopper has already selected but has no locations yet selected? The dropdown should refresh and include the new option, without requiring the shopper to restart the flow.
- What happens if a shopper has already selected a departure location that a content editor unpublishes while the shopper is still mid-flow (e.g., en route to Instructions)? The system MUST fall back to the FR-048 cached/static content for that location's Customs Approval steps rather than showing a blank or broken carousel.
- How does the system handle a content management outage while a shopper is mid-flow (e.g., has already loaded the Trip Details screen)? The shopper should be able to continue using previously loaded/cached content rather than being blocked.
- What happens if server-side location detection reports a non-EU-27 country (e.g., a shopper is traveling from outside the EU)? Departure country pre-fill must fall back to the Phase 2 default (country of purchase) rather than pre-filling an invalid or unsupported country.
- What happens if both server-side and device-based location detection are unavailable or denied within the first few seconds of the Trip Details screen loading? The screen must render immediately with the Phase 2 fallback default rather than waiting/blocking on location detection.
- How does the system handle a shopper who has ad blockers or tracking-protection browser extensions that block analytics collection? The flow must continue to function normally for that shopper; only their events are absent from analytics, with no user-visible impact.
- What happens when a Customs Approval sub-step or Routing Outcome Content block is published in only some of the 7 supported languages? (Departure location names are untranslated proper nouns and are not affected by this case.) The screen must fall back to the English content for any language missing a translation, consistent with the existing Phase 1/2 fallback behavior, rather than showing blank text.
- What happens if device-based location resolves after the Trip Details screen has already rendered with a synchronous default, and the shopper has not yet interacted with the departure-country field? The field MAY silently update to the more accurate value with no loading indicator or layout shift; once the shopper interacts with the field, no further automatic updates occur.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-044**: System MUST source departure locations (used to populate the Trip Details cascading location dropdown) from a content management system instead of the Phase 2 hardcoded placeholder list. Each location MUST have a stable identifier, a single display name (not translated per-language — location names are proper nouns shown identically across all supported languages), a type (airport, train station, cruise port, dropbox, or other), and a display-country grouping used for the dropdown bucket, which MAY differ from the location's own real-world country (e.g., a cross-border location listed under a bordering EU-27 country).
- **FR-045**: System MUST source the Instructions screen content from the content management system instead of the Phase 2 hardcoded placeholders, structured as: (a) a **Customs Approval** step specific to the shopper's selected departure location, rendered as a horizontal carousel of one or two CMS-configurable sub-steps (heading, description, animation or image, and an optional "See Customs location" reference image/label) — two sub-steps are used only for locations with distinct before-security/after-security customs points; (b) a **Final Action** step determined by the existing routing decision (FR-035, `011-web-triage-core-screens`), with CMS-configurable heading/body text per outcome — "send form to Planet" (instructs the shopper to mail the stamped form; no functional upload action in this phase) or "keep the form" (informs the shopper no mailing is required and links to the external Shopper Portal to complete refund details).
- **FR-059**: The "keep the form" outcome's link to the external Shopper Portal MUST use a CMS-configurable URL field rather than a value hardcoded in application code, so content editors can update it without a redeploy.
- **FR-046**: Content editors MUST be able to create, edit, publish, and unpublish departure locations and instructions content through a content management admin interface without requiring a code change or application redeploy. Content created or edited but not yet published (draft state) MUST NOT be visible to shoppers; only published content is served.
- **FR-047**: Published content changes MUST become visible to shoppers starting a new screen view within 5 minutes of publishing (no manual cache-clearing or redeploy required).
- **FR-048**: If the content management system is unreachable when a shopper loads the Trip Details or Instructions screen, System MUST fall back to the most recently successfully retrieved content (or a clearly defined static fallback) rather than showing a blank, broken, or indefinitely loading screen.
- **FR-049**: System MUST determine an approximate departure country for a shopper using a geolocation cascade, attempted in this order, stopping at the first step that yields a usable EU-27 country: (1) a departure country the shopper has already explicitly selected in the current session, (2) server-side network/IP-based location, (3) device/browser-based location (only with shopper permission), (4) the existing Phase 2 default (country of purchase). On each Trip Details load within a session, the cascade re-evaluates from scratch unless the shopper has since made an explicit manual selection (FR-052); a prior non-manual default MAY change on re-evaluation.
- **FR-050**: Device/browser-based location detection MUST only be used with explicit shopper permission (i.e., only after the shopper's browser grants a location permission prompt); a declined or dismissed permission request MUST NOT block or delay progression through the flow.
- **FR-051**: If none of the geolocation cascade steps yield a usable EU-27 country, System MUST use the existing Phase 2 fallback default (country of purchase) with no visible error or blocking state.
- **FR-052**: Once a shopper has explicitly selected a departure country in the current session, no geolocation-based default (server-side or device-based) MUST overwrite that explicit choice, consistent with the existing Phase 2 rule (FR-030).
- **FR-053**: System MUST record analytics events for each major step of the flow (at minimum: welcome screen viewed, language selected, country of purchase selected, trip details submitted, instructions screen reached, and the routing outcome reached), sufficient to reconstruct a funnel and identify the last screen reached for sessions that do not complete the flow. Event delivery is best-effort; an event fired immediately before a shopper closes the tab or navigates away MAY be lost, consistent with analytics being non-blocking and non-critical to the shopper flow (FR-055).
- **FR-054**: Analytics events MUST include the routing outcome ("send form to Planet" vs. "digital customs") for sessions that reach the Instructions screen, so the product team can view the outcome split across real usage.
- **FR-055**: Analytics collection failures, unavailability, or being blocked by a shopper's browser/extensions MUST NOT produce any visible error, delay, or blocked navigation in the shopper-facing flow. This MUST be achieved by making all analytics calls non-blocking/fire-and-forget — the flow MUST NOT await an analytics call before allowing navigation to continue.
- **FR-056**: System MUST NOT record analytics events containing directly identifying personal information (e.g., name, exact address, payment details); events MAY include the country/location and routing choices already part of the shopper's in-flow selections. This is enforced via an explicit allowlist of permitted per-event properties (see contracts/analytics-events.md) rather than a denylist — any property not on that list MUST NOT be sent.
- **FR-057**: All shopper-facing content and controls introduced by this phase (updated location/instructions content, geolocation-driven pre-fill) MUST continue to meet the existing Phase 1/2 standards for translation coverage (7 supported languages with English fallback), WCAG 2.1 AA accessibility, mobile-first responsive layout, and RTL mirroring for Arabic.
- **FR-058**: Analytics collection MUST operate in an anonymous, cookie-less mode — no persistent per-shopper visitor identifier MUST be created or stored, and server-side IP addresses used for either analytics or geolocation MUST NOT be retained beyond the immediate request — so that no shopper-facing consent banner or opt-in prompt is required for analytics collection. This decision may be revisited in a future iteration if persistent identifiers become necessary. Funnel/drop-off correlation (FR-053) relies on the analytics client's in-memory anonymous ID, which persists across client-side navigation within one continuous browser session but resets on a full page reload or new tab — sufficient to reconstruct a single visit's funnel without a persistent identifier.

### Key Entities

- **Managed Departure Location**: A departure location record (single display name, type — airport/train station/cruise port/dropbox/other —, and a display-country grouping) maintained in the content management system, replacing the Phase 2 hardcoded placeholder list. Editable and publishable by content editors; consumed by the Trip Details cascading location dropdown.
- **Managed Customs Approval Steps**: A per-departure-location record of one or two ordered sub-steps (heading, description, animation/image, optional reference image + label for "See Customs location") maintained in the content management system, replacing the Phase 2 hardcoded generic instructions block.
- **Managed Routing Outcome Content**: The "send form to Planet" and "keep the form" content blocks (heading, body text; "keep the form" additionally has a Shopper Portal URL field) shown on the Instructions screen's Final Action step, maintained in the content management system and selected via the existing routing decision (FR-035) — shared across all locations for a given outcome, not per-location.
- **Detected Departure Country**: The result of the geolocation cascade (session choice → server-side network location → device location → country-of-purchase fallback) used to pre-fill departure country on the Trip Details screen. Not persisted beyond the current session; recomputed each time the cascade is evaluated.
- **Flow Analytics Event**: A record of a shopper reaching a specific step of the flow or making a specific routing-relevant choice (screen name, timestamp, routing outcome where applicable), used to build funnel and drop-off reporting. Contains no directly identifying personal information.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-016**: A content editor can add a new departure location or edit instructions text and see it live for shoppers within 5 minutes of publishing, with zero code changes or engineering involvement.
- **SC-017**: 100% of departure locations and instructions content shown to shoppers originates from the content management system (no Phase 2 hardcoded placeholder content remains reachable in production).
- **SC-018**: When the content management system is unreachable, 100% of affected screen loads during testing still render usable content (fallback or cached) rather than a blank or broken screen.
- **SC-019**: For shoppers whose real departure country differs from their country of purchase and whose location can be determined, the departure country pre-fill matches their actual departure country in at least 90% of simulated/test cases where server-side or device location is available.
- **SC-020**: Denying or being unable to complete geolocation detection never prevents a shopper from proceeding through the Trip Details screen — measured as zero blocked-progression incidents across test scenarios covering denial, timeout, and unavailability.
- **SC-021**: The product team can identify, for any given week of usage, the percentage of sessions that reach each screen of the flow and the last screen reached for sessions that did not complete, using only the analytics dashboard (no manual log inspection).
- **SC-022**: Analytics collection issues (blocked, unreachable, or failing) result in zero shopper-visible errors or delays across test scenarios simulating ad-blockers and network failures.
- **SC-023**: All shopper-facing screens affected by this phase continue to pass WCAG 2.1 Level AA automated accessibility checks with zero violations, consistent with the Phase 1/2 standard.

## Assumptions

- This phase corresponds to Slices 7, 8, and 9 of the original Web Triage App plan (Vercel Edge Middleware & Geolocation, Keystatic CMS, PostHog Analytics respectively) and builds directly on the Country of Purchase, Trip Details, and Instructions screens delivered in `011-web-triage-core-screens` (Phase 2).
- The three integrations in this phase (content management, geolocation, analytics) are independent of one another and may be delivered and released in any order or in parallel; each is written as its own prioritized user story for that reason.
- "Content management system" refers to the previously chosen CMS (Keystatic, per the project's existing architecture decision) with Cloud-hosted admin access for a small number (1–2) of content editors; broader multi-role editorial permissions are out of scope for this phase. All 1–2 content editors share a single flat role with full create/edit/publish/unpublish access (FR-046); no reviewer/approver workflow or per-role permission restriction is introduced this phase.
- Server-side network/IP-based location detection relies on the hosting platform's existing edge/request-geolocation capability (per the project's existing architecture decision to use Vercel); no new backend service is introduced.
- Device/browser-based geolocation is a best-effort fallback only, used solely to refine the departure-country default — it is never required to complete the flow, and shoppers who deny it experience no degradation beyond receiving the Phase 2 default.
- Analytics uses the previously chosen product-analytics tool (PostHog, per the project's existing architecture decision); this spec covers the events and business outcomes needed, not the specific SDK wiring.
- The digital-customs countries list and the underlying routing-decision logic themselves are unchanged by this phase; only the content shown once a route is determined moves from hardcoded placeholders to CMS-managed content.
- No new EU-27 countries, languages, or screens are introduced in this phase — the scope is limited to replacing placeholder data sources and adding geolocation/analytics behavior behind the existing Phase 2 screens.
- The Figma design's self-service "Upload stamped form" action and the real-world `country_specific_flow` per-location override structure are explicitly deferred to a future phase (see Clarifications, Session 2026-07-17); this phase renders plain "mail the form to Planet" copy for the send-to-planet outcome and each location's default (non-override) steps only.
- Analytics events are aggregate/behavioral in nature and are not used to build individually identifying shopper profiles; no new consent flow beyond existing device-permission prompts (e.g., browser geolocation permission) is introduced by this spec — analytics runs anonymous/cookie-less (per FR-058) specifically to avoid requiring a consent banner.
