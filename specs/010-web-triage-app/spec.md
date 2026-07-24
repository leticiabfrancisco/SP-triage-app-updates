# Feature Specification: Web Triage App — Phase 1 Foundation

**Feature Branch**: `010-web-triage-app`

**Created**: 2026-07-16

**Status**: Draft

**Input**: User description: "New `packages/triage-web` SvelteKit package. Phase 1 covers project scaffold with Vercel deployment and i18n foundation with multi-language support. Entry point is a static QR code at `/form-scan/{country_code}`. The app guides shoppers through a tax-free refund triage flow: language selection → country of purchase → trip details → decision routing → location-specific customs instructions."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Shopper Accesses Triage App via QR Code (Priority: P1)

A shopper in a retail store scans a static QR code printed at the point of sale. The QR code links to `/form-scan/{country_code}` (e.g., `/form-scan/es` for Spain). The shopper's browser loads the triage web app, which displays a welcome screen in their detected language. The page renders correctly on mobile devices and loads quickly.

**Why this priority**: This is the foundational entry point for the entire triage flow. Without a deployable app that resolves the QR code URL, no subsequent features can function.

**Independent Test**: Can be fully tested by scanning a QR code (or navigating to the URL) and verifying the app loads with a basic welcome page at the correct route.

**Acceptance Scenarios**:

1. **Given** a shopper scans a QR code for Spain, **When** the browser navigates to `/form-scan/es`, **Then** the app loads a welcome screen with the country code `es` captured as a route parameter.
2. **Given** a shopper navigates to `/form-scan/fr`, **When** the page loads, **Then** the app renders a fully interactive welcome screen within 3 seconds as measured by Lighthouse Time to Interactive with simulated 4G throttling (1.6 Mbps throughput, 150ms RTT).
3. **Given** a shopper navigates to `/form-scan/invalid`, **When** the country code is not in the EU-27 set (AT, BE, BG, HR, CY, CZ, DK, EE, FI, FR, DE, GR, HU, IE, IT, LV, LT, LU, MT, NL, PL, PT, RO, SK, SI, ES, SE), **Then** the app displays a branded error screen with heading "This link is invalid", an explanation "The link you followed doesn't match a supported country.", and retailer guidance "Please contact the retailer for a valid link." — all rendered in the shopper's detected language.
4. **Given** a shopper navigates to bare `/form-scan/` without a country code, **When** the page loads, **Then** the app displays the same branded error screen as for invalid country codes.
5. **Given** a developer pushes a commit to the repository, **When** the CI/CD pipeline runs, **Then** the app is automatically deployed to a Vercel preview environment and the preview URL returns HTTP 200 on `/form-scan/es`.
6. **Given** a shopper's browser has JavaScript disabled, **When** they navigate to `/form-scan/es`, **Then** the app displays a `<noscript>` message in English: "This app requires JavaScript to run. Please enable JavaScript in your browser settings."

---

### User Story 2 - Shopper Sees App in Their Language (Priority: P1)

A shopper opens the triage app and the interface appears in their preferred language, automatically detected from their browser settings. If the detected language is not supported, English is used as the fallback. The shopper can see all UI text — headings, labels, buttons, descriptions — in the detected language.

**Why this priority**: Language accessibility is critical for an international shopper-facing app. Shoppers in EU retail environments speak diverse languages, and presenting the app in their language is essential for comprehension and task completion.

**Independent Test**: Can be tested by changing browser language preferences and verifying the app renders in the corresponding language, or falls back to English.

**Acceptance Scenarios**:

1. **Given** a shopper's browser is set to French, **When** they open the triage app, **Then** all UI text displays in French.
2. **Given** a shopper's browser is set to Japanese (unsupported), **When** they open the triage app, **Then** all UI text displays in English as the fallback language.
3. **Given** a shopper's browser sends multiple language preferences (e.g., `de, en-US, fr`), **When** the app detects languages, **Then** it selects the first supported language from the preference list (German in this case).
4. **Given** the app is loading for the first time, **When** the page hydrates, **Then** all translation bundles are available immediately (statically imported, no network fetch required) and no loading spinner or skeleton is shown.

---

### User Story 3 - Shopper Changes Language Manually (Priority: P2)

A shopper opens the triage app and the language was auto-detected incorrectly (or they prefer a different language). The shopper taps a language selection control, a bottom sheet appears listing all supported languages, and they select their preferred language. The entire interface immediately updates to the chosen language. Their choice persists across page reloads and future visits.

**Why this priority**: While auto-detection covers most cases, manual override is necessary for shoppers using shared devices, those with misconfigured browser settings, or those who simply prefer a different language.

**Independent Test**: Can be tested by selecting a language from the language picker, verifying the UI updates, reloading the page, and confirming the selection persists.

**Acceptance Scenarios**:

1. **Given** the app is displaying in English, **When** the shopper opens the language selector and chooses Spanish, **Then** all UI text immediately re-renders in Spanish within a single animation frame (≤16ms).
2. **Given** the shopper previously selected German, **When** they close and reopen the browser, **Then** the app loads in German (persisted from their prior selection via localStorage).
3. **Given** the shopper is on the language selection bottom sheet, **When** they view the language list, **Then** all 7 supported languages are displayed with their native names (e.g., "Français", "Deutsch", "العربية") and a checkmark indicator next to the currently selected language.
4. **Given** the shopper rapidly toggles between languages, **When** they make multiple selections in quick succession, **Then** the app renders in the last-selected language (no intermediate state corruption).
5. **Given** the shopper opens the bottom sheet, **When** they tap outside the sheet, swipe down, or press the close button, **Then** the sheet dismisses and focus returns to the trigger button.
6. **Given** the shopper opens the bottom sheet, **When** they press the Escape key, **Then** the sheet dismisses and focus returns to the trigger button.

---

### User Story 4 - Welcome Screen Communicates Purpose (Priority: P2)

A shopper arrives at the triage app and sees a clear welcome screen branded with "Shopper Portal from Planet". The screen communicates the purpose of the flow ("Get ready to complete your Tax Free refund"), outlines the 3 steps ahead (where you shopped, departure details, next steps), and provides a clear call-to-action button to begin. The header includes the Shopper Portal logo and a language selector trigger.

**Why this priority**: The welcome screen sets expectations and builds confidence. Without clear onboarding, shoppers may abandon the flow before starting.

**Independent Test**: Can be tested by loading the app and verifying the welcome screen layout, branding, step descriptions, and CTA button match the Figma design.

**Acceptance Scenarios**:

1. **Given** a shopper opens `/form-scan/es`, **When** the welcome screen loads, **Then** they see the heading "Get ready to complete your Tax Free refund" (in their language), a subtitle "Just 3 quick steps. We'll guide you through everything.", and three benefit items: "Where you shopped", "Your departure details", "Your next steps" — each accompanied by an illustrative icon.
2. **Given** the shopper is on the welcome screen, **When** they view the header, **Then** they see the "Shopper Portal" logo with "from Planet" branding and a globe icon with the current language code as the language selector trigger.
3. **Given** the shopper is on the welcome screen, **When** they tap "Start", **Then** no navigation occurs (Phase 1 placeholder — the CTA button is present but the next step is not implemented until Phase 2). The button remains interactive to validate the design layout.

---

### Edge Cases

- ~~What happens when the app is accessed without a country code (e.g., bare `/form-scan/`)?~~ **Resolved**: Same branded error screen as invalid country codes — displays in detected language with guidance to contact the retailer.
- ~~How does the app behave when localStorage is unavailable (private browsing mode)?~~ **Resolved**: Language selection degrades gracefully — works in-memory for the current session only, no persistence across reloads. This also applies when the browser blocks all cookies and localStorage.
- ~~What happens when the app is accessed on a very old mobile browser that lacks modern JavaScript support?~~ **Deferred**: Out of scope for Phase 1. The app targets Safari 17+ and Chrome 120+. Older browsers see a blank page. A `<noscript>` fallback in English is provided for browsers with JavaScript disabled entirely.
- ~~How does the app handle extremely slow network connections during initial load?~~ **Deferred**: Out of scope for Phase 1. Since all translation bundles are statically imported (no dynamic fetching), initial load only depends on the main JS bundle arriving. The app relies on SvelteKit's default loading behavior. A future phase may add a service worker for offline support.
- ~~What happens if translation files fail to load for the detected language?~~ **Resolved**: All translation bundles are statically imported at build time, so they cannot fail to load independently. English is the guaranteed fallback if the detected language code does not match any bundle.
- ~~What happens on tablet viewports (768px–1024px)?~~ **Resolved**: The layout uses a centered container with a max-width of 600px. On tablets, the content appears centered with whitespace margins.
- ~~What happens when a shopper navigates directly to a deep URL within the triage flow?~~ **Resolved**: Phase 1 has only one route (`/form-scan/[country_code]`). There are no deeper routes. Future phases will define sequential flow enforcement.
- ~~What is the browser back-button behavior on the welcome screen?~~ **Resolved**: The welcome screen is the first (and only) screen in Phase 1. Pressing back navigates away from the app entirely (standard browser behavior). No custom back-button handling is required.
- ~~What happens with high-DPI/Retina displays?~~ **Resolved**: The logo is SVG (resolution-independent). No raster images are used in Phase 1. Icons are inline SVG or CSS.

## Clarifications

### Session 2026-07-16

- Q: What should happen when a shopper navigates to an invalid or missing country code? → A: Show a branded error screen in detected language with heading "This link is invalid", explanation "The link you followed doesn't match a supported country.", and guidance "Please contact the retailer for a valid link."
- Q: What should happen when localStorage is unavailable (e.g., private browsing)? → A: Degrade gracefully — language selection works for the current session only (in-memory), no persistence across reloads.
- Q: Should Phase 1 include analytics or error tracking? → A: No — PostHog analytics deferred to Phase 3.
- Q: What should happen if translation files fail to load for the detected language? → A: All translations are statically imported at build time; they cannot fail independently. English is the guaranteed fallback for unknown language codes.
- Q: What accessibility standard should the app target? → A: WCAG 2.1 Level AA.
- Q: What happens when the shopper taps "Start" on the welcome screen? → A: In Phase 1 the CTA button is a no-op placeholder. Phase 2 will implement the next step in the flow.
- Q: What is the language detection priority? → A: localStorage (key `triage-web-lang`) → `navigator.languages` (first supported match, normalized to base code) → English fallback.
- Q: How are language names displayed in the selector? → A: Native names only (e.g., "Français", "العربية"), no English labels.
- Q: How should brand names appear in translations? → A: "Planet" and "Shopper Portal" are not translated — they appear as-is in all language bundles.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST serve a web application at the `/form-scan/[country_code]` route, where `country_code` is a dynamic parameter.
- **FR-002**: System MUST deploy automatically to Vercel with preview deployments for pull requests and production deployments for the main branch. A deployment is considered successful when the build completes and the preview URL returns HTTP 200 on `/form-scan/es`.
- **FR-003**: System MUST detect the shopper's preferred language from the browser's `navigator.languages` array on first visit, normalizing locale codes to base codes (e.g., `en-US` → `en`) and selecting the first code present in the supported language set.
- **FR-004**: System MUST support exactly 7 languages: English (en), French (fr), German (de), Spanish (es), Italian (it), Portuguese (pt), and Arabic (ar).
- **FR-005**: System MUST fall back to English when the detected browser language is not in the supported language set.
- **FR-005a**: System MUST statically import all translation bundles at build time (no dynamic network fetching). English is the guaranteed fallback — if the resolved language code does not match any bundle, English strings are used.
- **FR-006**: System MUST provide a language selection UI as a bottom sheet overlay (using the HTML `<dialog>` element with `.showModal()`) allowing the shopper to choose from all 7 supported languages. The sheet MUST be dismissible by: tapping outside the sheet, swiping down, pressing a close button, or pressing the Escape key.
- **FR-007**: System MUST persist the shopper's language selection in localStorage (key: `triage-web-lang`) so it survives page reloads and return visits. When localStorage is unavailable (private browsing, storage quota, or browser blocking all storage), the system MUST degrade gracefully by maintaining the selection in memory for the current session only (no persistence across reloads, no error shown to the user).
- **FR-008**: System MUST re-render all visible UI text within a single animation frame (≤16ms) when the language selection changes (no page reload required). The reactive store drives re-render; the last selection wins when rapid toggling occurs.
- **FR-009**: System MUST display the welcome/start screen with: (1) "Shopper Portal from Planet" branding in the header, (2) heading: "Get ready to complete your Tax Free refund", (3) subtitle: "Just 3 quick steps. We'll guide you through everything.", (4) three benefit steps with inline SVG icons: "Where you shopped", "Your departure details", "Your next steps", and (5) a primary CTA button labeled "Start". Layout matches the Figma design (node 18587:13836) at 360px viewport width — proportional fidelity (all specified elements present, correct hierarchy, no layout breakage) rather than pixel-perfect tolerance.
- **FR-010**: System MUST display the "Shopper Portal from Planet" logo (SVG) in the page header on all screens, with a globe icon and current language code as the language selector trigger.
- **FR-011**: System MUST validate that the `country_code` route parameter is a valid EU-27 country code. The EU-27 set is: AT, BE, BG, HR, CY, CZ, DK, EE, FI, FR, DE, GR, HU, IE, IT, LV, LT, LU, MT, NL, PL, PT, RO, SK, SI, ES, SE. Validation is case-insensitive (input normalized to lowercase). For invalid or missing codes (including bare `/form-scan/` without a country code), the system MUST display a branded error screen in the shopper's detected language with: heading "This link is invalid", message "The link you followed doesn't match a supported country.", and guidance "Please contact the retailer for a valid link."
- **FR-012**: System MUST render correctly on mobile viewports with 360px as the primary target width. The layout MUST be fluid from 320px minimum to 600px maximum content width. On viewports wider than 600px (tablets, desktop), content is centered with whitespace margins. Landscape orientation uses the same fluid layout — no orientation-specific behavior changes.
- **FR-013**: System MUST store all translatable UI strings in TypeScript translation modules (one per language), separate from the UI presentation layer. Translation keys use dot-notation namespacing (e.g., `welcome.heading`, `error.invalid_link.title`). Brand names ("Planet", "Shopper Portal") are not translated and appear as-is in all bundles.
- **FR-014**: System MUST exist as a separate package (`packages/triage-web`) within the existing monorepo, with independent builds (`pnpm build` from the package root) and zero cross-package runtime dependencies.
- **FR-015**: System MUST conform to WCAG 2.1 Level AA accessibility standards including: semantic HTML (`<header>`, `<main>`, `<nav>` landmarks), minimum 4.5:1 color contrast for text and 3:1 for UI components, full keyboard navigability (Tab through interactive elements in DOM order), screen reader compatibility, focus trap within the language bottom sheet when open, and focus return to trigger element on sheet close.
- **FR-016**: System MUST set `<html lang>` and `<html dir>` attributes reactively based on the current language selection. When Arabic is selected, `dir="rtl"` triggers layout mirroring: content alignment flips, the language selector trigger moves to the left side of the header, and the bottom sheet close button appears on the left.
- **FR-017**: System MUST respect the `prefers-reduced-motion: reduce` media query by disabling the bottom sheet slide-up animation and any other CSS transitions.
- **FR-018**: System MUST provide a `<noscript>` element in `app.html` displaying the message "This app requires JavaScript to run. Please enable JavaScript in your browser settings." in English.
- **FR-019**: System MUST announce language changes to screen readers via an `aria-live="polite"` region that states the new language name after selection.
- **FR-020**: System MUST use the language detection priority chain as a formal requirement: (1) localStorage key `triage-web-lang` → (2) first supported match from `navigator.languages` (normalized to base code) → (3) English fallback. On manual selection, the store updates to the new code, persists to localStorage, and subsequent visits use priority (1).
- **FR-021**: System MUST ensure all interactive touch targets (CTA button, language selector trigger, language list items, close button) meet a minimum size of 44×44 CSS pixels per WCAG 2.5.5.
- **FR-022**: System MUST render the error screen with appropriate accessibility: a heading structure (`<h1>`) for the error title so screen readers convey the error state, and an `aria-live="assertive"` or `role="alert"` attribute to announce the error on navigation.
- **FR-023**: System MUST use SVG exclusively for the logo and all icons (no raster images) ensuring resolution independence on high-DPI/Retina displays.
- **FR-024**: All translation bundles MUST accommodate text expansion (e.g., German text ~30% longer than English) through flexible containers that grow vertically. No text truncation is permitted on any supported language.

### Non-Functional Requirements

- **NFR-001**: Total JavaScript bundle size MUST be under 100KB gzipped for the initial route.
- **NFR-002**: No environment variables are required for Phase 1 (all content is static). No custom security headers or CSP configuration beyond Vercel defaults.
- **NFR-003**: Static assets (JS, CSS, SVG) use Vercel's default immutable cache headers with content-hash filenames.
- **NFR-004**: Phase 1 uses the Vercel auto-generated preview URL. Custom domain configuration is deferred to a future phase.
- **NFR-005**: No pluralization rules are required for Phase 1 (all translation strings are singular/static phrases with no variable interpolation).
- **NFR-006**: The app is a fully static SvelteKit build (no server-side rendering, no edge functions, no ISR). Vercel adapter produces static output only.

### Key Entities

- **Country Code**: A 2-letter ISO 3166-1 alpha-2 code (case-insensitive, normalized to lowercase) identifying the EU-27 country where the shopper made their purchase. Extracted from the QR code URL path parameter. The complete EU-27 set: AT, BE, BG, HR, CY, CZ, DK, EE, FI, FR, DE, GR, HU, IE, IT, LV, LT, LU, MT, NL, PL, PT, RO, SK, SI, ES, SE.
- **Supported Language**: One of exactly 7 languages the app supports. Each has a BCP 47 locale code, a native display name, and a text direction (`ltr` or `rtl`). The set: en (English), fr (Français), de (Deutsch), es (Español), it (Italiano), pt (Português), ar (العربية).
- **Language Preference**: The shopper's current language selection, resolved by strict priority chain: (1) localStorage key `triage-web-lang` → (2) first supported match from `navigator.languages` (normalized to base code) → (3) English fallback.
- **Translation Bundle**: A TypeScript module exporting a `Record<TranslationKey, string>` for a specific language, covering all UI labels, headings, buttons, and descriptions. All bundles are statically imported at build time.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Shoppers can load the triage app from a QR code URL and see a fully rendered welcome screen within 3 seconds, as measured by Lighthouse Time to Interactive with Chrome DevTools network throttling set to "Slow 4G" (1.6 Mbps throughput, 150ms RTT, simulated CPU 4× slowdown).
- **SC-002**: The app correctly auto-detects the shopper's language on first visit for all 7 supported languages, verified by setting `navigator.languages` in tests and confirming the rendered text matches the corresponding bundle.
- **SC-003**: 100% of UI-visible text is sourced from translation modules — verified by grep/search of `.svelte` component files for quoted natural-language strings (brand names "Planet" and "Shopper Portal" excluded as they are intentionally non-translated).
- **SC-004**: Language selection persists across sessions — a shopper returning to the app sees it in their previously chosen language without re-selecting, verified by writing to localStorage key `triage-web-lang` and reloading.
- **SC-005**: The app deploys successfully to Vercel preview environments on every pull request, with zero manual intervention. Success defined as: build completes without error and preview URL returns HTTP 200 on `/form-scan/es`.
- **SC-006**: The welcome screen layout passes visual review against the Figma design (Shopper Portal EU Handoff, node 18587:13836) at the 360px mobile viewport. Acceptance criteria: all specified elements present (logo, heading, subtitle, 3 steps, CTA), correct visual hierarchy (heading > subtitle > steps > CTA), no layout breakage or overflow. Tolerance is proportional fidelity, not pixel-perfect. If the Figma design changes post-implementation, the contracts/routes.md content specifications serve as the authoritative reference.
- **SC-007**: The app loads and functions correctly on Safari 17+ (iOS) and Chrome 120+ (Android), covering 95%+ of the target shopper demographic. Verified by manual testing on at least one device per browser.
- **SC-008**: All screens pass WCAG 2.1 Level AA automated accessibility checks using axe-core (via vitest-axe, default WCAG 2.1 AA ruleset) with zero violations.

## Assumptions

- The existing monorepo `pnpm-workspace.yaml` uses a `packages/*` glob that will automatically include the new `packages/triage-web` package without structural changes. (Validated: current config uses `packages:` with `- 'packages/*'` pattern.)
- Vercel is the target hosting platform and the team has access to create a new Vercel project connected to this repository. If Vercel access is unavailable, `pnpm build && pnpm preview` from the package root provides a local equivalent for development validation.
- The 7 supported languages (en, fr, de, es, it, pt, ar) are fixed at project start; adding new languages later is a content task (adding a new `.ts` translation module), not a code change.
- The existing kiosk flow in `packages/frontend` remains unchanged and is not affected by this new package.
- Scanbot document scanning is NOT part of this feature and will not be accessible from the triage flow.
- Analytics and error tracking (PostHog) are NOT in scope for Phase 1; they are planned for Phase 3.
- The welcome screen content (headings, benefit descriptions) is static and does not require a CMS for Phase 1.
- No backend API is required for Phase 1; all data is static content and client-side state.
- Right-to-left (RTL) layout support for Arabic includes full layout mirroring: content alignment flips, navigation controls reposition, and the bottom sheet renders RTL-aligned.
- The choice of `accept-language-parser` or equivalent library for parsing `navigator.languages` is an implementation decision, not a requirement — FR-003 specifies the behavior, not the tool.
- Phase 1 does not require pluralization, variable interpolation, or ICU message format — all translation strings are static phrases.
- No custom domain is configured for Phase 1. The Vercel auto-generated preview/production URLs are the deployment target. QR codes in production will be updated to point to the final domain in a future phase.
