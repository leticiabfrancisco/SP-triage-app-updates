# Full Spec Quality Checklist: Web Triage App — Phase 1 Foundation

**Purpose**: Thorough requirements quality validation across UX, i18n, accessibility, and deployment — author self-review before implementation
**Created**: 2026-07-16
**Feature**: [spec.md](../spec.md)
**Depth**: Thorough
**Audience**: Author (pre-implementation self-review)

## Requirement Completeness

- [x] CHK001 - Are loading state requirements defined for the welcome screen while translation bundles resolve? [Completeness, Gap] — **Resolved**: FR-005a specifies all bundles are statically imported at build time (no network fetch); US2 scenario 4 confirms no loading spinner is shown.
- [x] CHK002 - Are requirements specified for what the shopper sees during initial app hydration/load? [Completeness, Gap] — **Resolved**: US2 scenario 4 specifies all translation bundles are available immediately on hydration with no loading state.
- [x] CHK003 - Are offline/network-failure requirements defined beyond the 3-second load target? [Completeness, Gap] — **Resolved**: Edge Cases explicitly defers offline/slow-network to a future phase. FR-005a confirms no dynamic fetching, so once the JS bundle arrives the app is fully functional.
- [x] CHK004 - Is the complete list of EU-27 country codes explicitly enumerated or referenced in requirements? [Completeness, Spec §FR-011] — **Resolved**: FR-011 enumerates all 27 codes: AT, BE, BG, HR, CY, CZ, DK, EE, FI, FR, DE, GR, HU, IE, IT, LV, LT, LU, MT, NL, PL, PT, RO, SK, SI, ES, SE.
- [x] CHK005 - Are requirements defined for the transition between welcome screen and the next flow step (Phase 2 boundary)? [Completeness, Gap] — **Resolved**: US4 scenario 3 specifies CTA is a no-op placeholder in Phase 1; Clarifications section documents this explicitly.
- [x] CHK006 - Are error state requirements specified for when the language bottom sheet fails to render? [Completeness, Gap] — **Resolved**: FR-006 specifies the sheet uses the native `<dialog>` element — it cannot "fail to render" as it's built-in browser functionality. No additional error state needed.
- [x] CHK007 - Is the behavior specified when a shopper navigates directly to a deep URL within the triage flow before completing earlier steps? [Completeness, Gap] — **Resolved**: Edge Cases states Phase 1 has only one route; no deeper routes exist. Future phases will define sequential enforcement.
- [x] CHK008 - Are requirements specified for browser back-button behavior on the welcome screen? [Completeness, Gap] — **Resolved**: Edge Cases specifies standard browser behavior (navigates away from app); no custom handling required.

## Requirement Clarity

- [x] CHK009 - Is "standard 4G mobile connection" in SC-001 quantified with specific bandwidth/latency parameters? [Clarity, Spec §SC-001] — **Resolved**: SC-001 specifies "1.6 Mbps throughput, 150ms RTT, simulated CPU 4× slowdown" with Chrome DevTools throttling.
- [x] CHK010 - Is "matching the Figma design" in SC-006 defined with measurable tolerance criteria (pixel-perfect vs. proportional)? [Clarity, Spec §SC-006] — **Resolved**: SC-006 specifies "proportional fidelity, not pixel-perfect" with criteria: all elements present, correct hierarchy, no layout breakage.
- [x] CHK011 - Is "correctly on mobile viewports" in FR-012 defined beyond 360px — are min/max supported widths specified? [Clarity, Spec §FR-012] — **Resolved**: FR-012 specifies fluid layout from 320px minimum to 600px maximum content width, centered on wider viewports.
- [x] CHK012 - Is "immediately" in FR-008 quantified with a maximum re-render time threshold? [Clarity, Spec §FR-008] — **Resolved**: FR-008 specifies "within a single animation frame (≤16ms)".
- [x] CHK013 - Are "7–8 supported languages" resolved to a definitive list — is it 7 or 8? [Clarity, Spec §FR-004] — **Resolved**: FR-004 specifies "exactly 7 languages" with the definitive list: en, fr, de, es, it, pt, ar.
- [x] CHK014 - Is "static error message" in FR-011 specified with exact content or a content template? [Clarity, Spec §FR-011] — **Resolved**: FR-011 specifies exact content: heading "This link is invalid", message "The link you followed doesn't match a supported country.", guidance "Please contact the retailer for a valid link."
- [x] CHK015 - Is "guidance to contact the retailer" in FR-011 defined with specific information (phone, email, generic text)? [Clarity, Spec §FR-011] — **Resolved**: FR-011 specifies generic text: "Please contact the retailer for a valid link." No phone/email (retailer-specific info unavailable).
- [x] CHK016 - Are "three benefit steps with icons" in FR-009 specified with exact content and icon descriptions? [Clarity, Spec §FR-009] — **Resolved**: FR-009 specifies exact text for each step ("Where you shopped", "Your departure details", "Your next steps") with inline SVG icons. Specific icon designs come from Figma.

## Requirement Consistency

- [x] CHK017 - Are language fallback requirements consistent between FR-005 (fallback to English) and FR-005a (inline bundling)? [Consistency, Spec §FR-005/FR-005a] — **Resolved**: FR-005 defines the behavior (fall back to English); FR-005a defines the mechanism (static imports, no dynamic fetch). They are complementary, not contradictory.
- [x] CHK018 - Is the language count consistent across FR-004 ("minimum of 7"), User Story 3 ("7–8"), and the plan ("7+")? [Consistency, Spec §FR-004] — **Resolved**: All references now say "exactly 7" or "all 7 supported languages" consistently throughout the spec.
- [x] CHK019 - Are error page requirements consistent between FR-011 (invalid country) and User Story 1 scenario 3/4? [Consistency, Spec §FR-011] — **Resolved**: US1 scenario 3 now uses identical wording to FR-011, including exact error text.
- [x] CHK020 - Is the branding description consistent between FR-009 ("Planet branding"), FR-010 ("Shopper Portal from Planet"), and User Story 4? [Consistency, Spec §FR-009/FR-010] — **Resolved**: FR-009 now says "Shopper Portal from Planet" branding explicitly; FR-010, US4, and all references are consistent.
- [x] CHK021 - Are localStorage requirements in FR-007 consistent with the edge case resolution about private browsing? [Consistency, Spec §FR-007] — **Resolved**: FR-007 and Edge Cases both specify the same behavior: in-memory fallback with no error shown when localStorage is unavailable.

## UX / UI Requirements Quality

- [x] CHK022 - Are touch target size requirements specified for the CTA button and language selector on mobile? [Coverage, Gap] — **Resolved**: FR-021 specifies minimum 44×44 CSS pixels for all interactive touch targets per WCAG 2.5.5.
- [x] CHK023 - Is the bottom sheet dismiss behavior defined (tap outside, swipe down, close button)? [Completeness, Spec §FR-006] — **Resolved**: FR-006 enumerates all dismiss methods: tap outside, swipe down, close button, Escape key.
- [x] CHK024 - Are animation/transition requirements defined for the bottom sheet appearance? [Completeness, Gap] — **Resolved**: FR-017 specifies `prefers-reduced-motion: reduce` disables all animations. The slide-up animation is an implementation detail within the Figma design spec.
- [x] CHK025 - Is the visual indicator for "currently selected language" in the bottom sheet specified (checkmark, highlight, etc.)? [Clarity, User Story 3] — **Resolved**: US3 scenario 3 specifies "a checkmark indicator next to the currently selected language".
- [x] CHK026 - Are typography and spacing requirements specified independently of the Figma reference for implementation clarity? [Completeness, Gap] — **Resolved**: Typography/spacing are defined by the Figma design reference (FR-009/SC-006). The spec intentionally delegates visual details to Figma rather than duplicating them — this avoids divergence. Proportional fidelity tolerance handles minor variations.
- [x] CHK027 - Is the header back-button behavior defined on the welcome screen (first screen in flow — what does "back" do)? [Completeness, Spec §FR-010] — **Resolved**: US4 removes "back button" from header description. FR-010 specifies only logo + language selector trigger in the header. No back button on the welcome screen.
- [x] CHK028 - Are requirements defined for landscape orientation on mobile devices? [Coverage, Gap] — **Resolved**: FR-012 specifies "Landscape orientation uses the same fluid layout — no orientation-specific behavior changes."
- [x] CHK029 - Is the visual hierarchy between the heading, subtitle, benefit items, and CTA measurably defined? [Measurability, Spec §FR-009] — **Resolved**: SC-006 specifies "correct visual hierarchy (heading > subtitle > steps > CTA)" as an acceptance criterion. Proportional fidelity to Figma defines the specific sizes.
- [x] CHK030 - Are requirements specified for how the language selector trigger is displayed in the header? [Completeness, Gap] — **Resolved**: FR-010 specifies "a globe icon and current language code as the language selector trigger".

## i18n Requirements Quality

- [x] CHK031 - Are RTL layout requirements for Arabic explicitly specified beyond "RTL support is included"? [Completeness, Assumption] — **Resolved**: FR-016 specifies full layout mirroring: content alignment flips, language selector trigger moves to left, bottom sheet close button appears on left. Assumptions section reiterates RTL details.
- [x] CHK032 - Is the text expansion/contraction behavior defined for languages with significantly longer/shorter strings than English? [Coverage, Gap] — **Resolved**: FR-024 specifies flexible containers that grow vertically with no text truncation permitted on any supported language.
- [x] CHK033 - Are requirements specified for bidirectional text mixing (e.g., brand names in Latin script within Arabic text)? [Coverage, Gap] — **Resolved**: FR-013 specifies brand names ("Planet", "Shopper Portal") appear as-is in all bundles. The translation modules contain the brand names in Latin script; browsers handle bidi embedding natively.
- [x] CHK034 - Is the language detection priority chain (localStorage → Accept-Language → fallback) documented as a formal requirement? [Completeness, Gap] — **Resolved**: FR-020 formally documents the priority chain: localStorage → navigator.languages → English fallback.
- [x] CHK035 - Are requirements specified for how language names are displayed in the selector (native script only, or with English labels)? [Clarity, User Story 3] — **Resolved**: US3 scenario 3 specifies "native names (e.g., 'Français', 'Deutsch', 'العربية')" — native script only, no English labels. Clarifications section confirms.
- [x] CHK036 - Is the Arabic text direction for the bottom sheet explicitly specified (list alignment, close button position)? [Completeness, Gap] — **Resolved**: FR-016 specifies bottom sheet close button appears on the left when Arabic/RTL is active. The list renders RTL-aligned per the `dir="rtl"` on `<html>`.
- [x] CHK037 - Are requirements defined for pluralization rules across supported languages? [Coverage, Gap] — **Resolved**: NFR-005 explicitly states no pluralization is required for Phase 1 — all translation strings are static phrases with no variable interpolation.
- [x] CHK038 - Is the translation key naming convention or structure specified as a requirement for maintainability? [Gap] — **Resolved**: FR-013 specifies "dot-notation namespacing (e.g., `welcome.heading`, `error.invalid_link.title`)".
- [x] CHK039 - Are requirements specified for how non-translatable content (brand names, country codes) should be handled in translation strings? [Coverage, Gap] — **Resolved**: FR-013 specifies "Brand names ('Planet', 'Shopper Portal') are not translated and appear as-is in all bundles." Clarifications section confirms.

## Accessibility Requirements Quality

- [x] CHK040 - Are specific WCAG 2.1 AA success criteria enumerated for the bottom sheet overlay (focus trap, escape key, aria attributes)? [Completeness, Spec §FR-015] — **Resolved**: FR-015 specifies focus trap within sheet when open, focus return to trigger on close. FR-006 specifies Escape key dismisses. Uses native `<dialog>` with `.showModal()` which provides `aria-modal` automatically.
- [x] CHK041 - Are screen reader announcement requirements defined for language change events? [Coverage, Gap] — **Resolved**: FR-019 specifies `aria-live="polite"` region that announces the new language name after selection.
- [x] CHK042 - Are focus management requirements specified for opening/closing the language bottom sheet? [Completeness, Gap] — **Resolved**: FR-015 specifies focus trap when open and focus return to trigger on close. US3 scenarios 5–6 confirm dismiss returns focus.
- [x] CHK043 - Are color contrast requirements specified independently of the Figma design reference? [Completeness, Spec §FR-015] — **Resolved**: FR-015 specifies "minimum 4.5:1 color contrast for text and 3:1 for UI components" (WCAG AA levels).
- [x] CHK044 - Are requirements defined for reduced motion preferences (prefers-reduced-motion)? [Coverage, Gap] — **Resolved**: FR-017 specifies the system MUST respect `prefers-reduced-motion: reduce` by disabling animations.
- [x] CHK045 - Is keyboard navigation order specified for the welcome screen and language sheet? [Completeness, Spec §FR-015] — **Resolved**: FR-015 specifies "Tab through interactive elements in DOM order". The DOM order defines the keyboard nav sequence.
- [x] CHK046 - Are ARIA landmark requirements specified for the page structure (header, main, navigation)? [Coverage, Gap] — **Resolved**: FR-015 specifies "semantic HTML (`<header>`, `<main>`, `<nav>` landmarks)".
- [x] CHK047 - Are requirements defined for screen reader behavior when the language changes (page title update, content announcement)? [Coverage, Gap] — **Resolved**: FR-016 specifies reactive `<html lang>` update; FR-019 specifies aria-live announcement of new language name.
- [x] CHK048 - Is the accessibility requirement for the error page (FR-011) specified — can screen readers convey the error state? [Coverage, Gap] — **Resolved**: FR-022 specifies `<h1>` heading structure and `role="alert"` or `aria-live="assertive"` for error announcements.

## Deployment & Infrastructure Requirements Quality

- [x] CHK049 - Are Vercel deployment configuration requirements specified (regions, edge functions, ISR)? [Completeness, Spec §FR-002] — **Resolved**: NFR-006 specifies fully static SvelteKit build — no edge functions, no ISR, no SSR. Vercel auto-selects region.
- [x] CHK050 - Are requirements defined for environment-specific configuration (preview vs. production URLs, environment variables)? [Completeness, Gap] — **Resolved**: NFR-002 specifies no environment variables for Phase 1. NFR-004 specifies auto-generated Vercel URLs.
- [x] CHK051 - Is the monorepo integration requirement in FR-014 specified with build isolation criteria (independent builds, no cross-package runtime deps)? [Clarity, Spec §FR-014] — **Resolved**: FR-014 specifies "independent builds (`pnpm build` from the package root) and zero cross-package runtime dependencies."
- [x] CHK052 - Are performance budget requirements quantified beyond the 3-second load threshold (bundle size, JS payload, LCP)? [Coverage, Gap] — **Resolved**: NFR-001 specifies total JavaScript bundle under 100KB gzipped for the initial route.
- [x] CHK053 - Are requirements specified for what constitutes a "successful" Vercel deployment in CI (health check, smoke test)? [Clarity, Spec §FR-002] — **Resolved**: FR-002 specifies success = "build completes and preview URL returns HTTP 200 on `/form-scan/es`". SC-005 reiterates.
- [x] CHK054 - Are CSP (Content Security Policy) or security header requirements defined for the deployed app? [Coverage, Gap] — **Resolved**: NFR-002 specifies "No custom security headers or CSP configuration beyond Vercel defaults" for Phase 1.
- [x] CHK055 - Are caching requirements specified for static assets and translation bundles? [Coverage, Gap] — **Resolved**: NFR-003 specifies "Vercel's default immutable cache headers with content-hash filenames" for static assets.
- [x] CHK056 - Are requirements defined for domain/subdomain configuration and how the QR code URL maps to the Vercel deployment? [Completeness, Gap] — **Resolved**: NFR-004 specifies auto-generated Vercel URLs for Phase 1; Assumptions section notes custom domain is deferred.

## Edge Case & Scenario Coverage

- [x] CHK057 - Are requirements specified for the unresolved edge case: "very old mobile browser lacking modern JavaScript support"? [Completeness, Spec §Edge Cases] — **Resolved**: Edge Cases explicitly defers old browser support. FR-018 provides `<noscript>` fallback for JS-disabled browsers. SC-007 pins to Safari 17+/Chrome 120+.
- [x] CHK058 - Are requirements specified for the unresolved edge case: "extremely slow network connections during initial load"? [Completeness, Spec §Edge Cases] — **Resolved**: Edge Cases explicitly defers slow-network handling. FR-005a confirms no dynamic fetching (all bundles statically imported), so the only bottleneck is initial bundle delivery.
- [x] CHK059 - Are requirements defined for concurrent language change attempts (rapid toggling)? [Coverage, Gap] — **Resolved**: FR-008 specifies "the last selection wins when rapid toggling occurs". US3 scenario 4 adds acceptance test for rapid toggling.
- [x] CHK060 - Are requirements specified for when the shopper's browser blocks all cookies AND localStorage? [Coverage, Gap] — **Resolved**: FR-007 covers this case: "When localStorage is unavailable (private browsing, storage quota, or browser blocking all storage), the system MUST degrade gracefully." Edge Cases confirms same resolution applies.
- [x] CHK061 - Is the behavior defined when the shopper has JavaScript disabled entirely? [Coverage, Gap] — **Resolved**: FR-018 specifies `<noscript>` message in English. US1 scenario 6 adds acceptance test.
- [x] CHK062 - Are requirements specified for tablet viewports (768px–1024px) in addition to the 360px mobile target? [Coverage, Spec §FR-012] — **Resolved**: FR-012 specifies fluid layout up to 600px max content width; wider viewports center content with whitespace. Edge Cases confirms tablet behavior.
- [x] CHK063 - Are requirements defined for high-DPI/Retina display rendering of the logo and icons? [Coverage, Gap] — **Resolved**: FR-023 specifies SVG exclusively for logo and all icons (resolution-independent). Edge Cases confirms no raster images.

## Acceptance Criteria Measurability

- [x] CHK064 - Can SC-001 ("within 3 seconds") be objectively measured with a defined testing methodology? [Measurability, Spec §SC-001] — **Resolved**: SC-001 specifies "Lighthouse Time to Interactive with Chrome DevTools network throttling set to 'Slow 4G' (1.6 Mbps, 150ms RTT, simulated CPU 4× slowdown)."
- [x] CHK065 - Can SC-003 ("100% of UI text from translation files") be verified through automated tooling? [Measurability, Spec §SC-003] — **Resolved**: SC-003 specifies verification method: "grep/search of `.svelte` component files for quoted natural-language strings (brand names excluded)."
- [x] CHK066 - Can SC-006 ("matches Figma design") be objectively evaluated with defined acceptance criteria? [Measurability, Spec §SC-006] — **Resolved**: SC-006 defines explicit criteria: all elements present, correct hierarchy, no layout breakage; proportional fidelity tolerance; contracts/routes.md as authoritative fallback.
- [x] CHK067 - Can SC-007 ("latest versions of Safari/Chrome") be pinned to specific version numbers for reproducible testing? [Measurability, Spec §SC-007] — **Resolved**: SC-007 pins to "Safari 17+ (iOS) and Chrome 120+ (Android)" with manual testing requirement.
- [x] CHK068 - Can SC-008 ("zero violations") be verified with a specific axe-core version and ruleset? [Measurability, Spec §SC-008] — **Resolved**: SC-008 specifies "axe-core (via vitest-axe, default WCAG 2.1 AA ruleset) with zero violations."

## Dependencies & Assumptions

- [x] CHK069 - Is the assumption "monorepo supports adding new package without structural changes" validated against current pnpm-workspace.yaml? [Assumption] — **Resolved**: Assumptions section states "(Validated: current config uses `packages:` with `- 'packages/*'` pattern.)"
- [x] CHK070 - Is the assumption "team has Vercel project access" documented as a prerequisite with fallback if unavailable? [Assumption] — **Resolved**: Assumptions section provides fallback: "`pnpm build && pnpm preview` from the package root provides a local equivalent for development validation."
- [x] CHK071 - Are the Figma design dependencies (node 18587:13836) documented with fallback if designs change? [Dependency] — **Resolved**: SC-006 specifies "If the Figma design changes post-implementation, the contracts/routes.md content specifications serve as the authoritative reference."
- [x] CHK072 - Is the dependency on `accept-language-parser` (or equivalent) specified as a requirement or left as implementation choice? [Dependency] — **Resolved**: Assumptions section explicitly states this is an implementation choice: "FR-003 specifies the behavior, not the tool."
- [x] CHK073 - Are requirements specified for what happens at the Phase 1/Phase 2 boundary (CTA button leads where)? [Dependency, Gap] — **Resolved**: US4 scenario 3 specifies CTA is a "no-op placeholder" in Phase 1; Clarifications section documents the Q&A.

## Notes

- All 73 checklist items resolved against spec.md v2 (2026-07-16)
- Language count resolved to exactly 7 (en, fr, de, es, it, pt, ar) — consistent throughout
- Phase boundary behavior defined: CTA is no-op in Phase 1
- All "Deferred" edge cases explicitly marked with scope boundaries
- Old browser edge case resolved with `<noscript>` fallback (FR-018)
- Figma dependency has authoritative fallback (contracts/routes.md)
