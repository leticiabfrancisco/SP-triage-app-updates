# Research: Web Triage App — Phase 1 Foundation

**Feature**: 010-web-triage-app | **Date**: 2026-07-16

## Research Task 1: SvelteKit + adapter-vercel Setup in Monorepo

**Context**: The triage-web package must coexist with `packages/frontend` (adapter-auto) and `packages/api` (Fastify) in the same pnpm monorepo.

**Decision**: Use `@sveltejs/adapter-vercel` with a dedicated `vercel.json` in `packages/triage-web` to scope Vercel config to this package only.

**Rationale**: `adapter-vercel` is the canonical SvelteKit adapter for Vercel, supporting edge functions, ISR, and Vercel-specific headers. The existing `packages/frontend` uses `adapter-auto` which auto-detects the platform — keeping them separate avoids config conflicts.

**Alternatives considered**:
- `adapter-auto` (auto-detects Vercel): Would work but loses explicit control over Vercel-specific features needed in later phases (edge middleware, geolocation headers).
- `adapter-static`: Would produce a fully static site but prevents future server-side features (edge geolocation in Phase 3).

**Key findings**:
- The pnpm workspace (`packages: ['packages/*']`) automatically includes `packages/triage-web` with no config change.
- Vercel project must be configured to set the root directory to `packages/triage-web` for the build.
- SvelteKit 2.x + Svelte 4.x aligns with the existing `packages/frontend` stack, enabling shared tooling knowledge.
- `vercel.json` should be placed at the package root (`packages/triage-web/vercel.json`) since Vercel's root directory setting scopes the build context.

---

## Research Task 2: i18n Approach for SvelteKit (No URL Prefix)

**Context**: The app needs 7+ languages with browser auto-detection, manual override, localStorage persistence, and no language prefix in the URL (per architecture decision in planning doc).

**Decision**: Custom lightweight i18n using Svelte writable stores + per-language TypeScript translation files + `accept-language-parser` for detection.

**Rationale**: The app has a small, well-defined set of UI strings (welcome screen, error messages, labels). A full i18n framework (e.g., `svelte-i18n`, `paraglide`) adds unnecessary complexity for Phase 1's scope. The existing `packages/frontend` already uses a similar pattern with `messages.ts` + `t()` function.

**Alternatives considered**:
- `svelte-i18n` / `@inlang/paraglide-sveltekit`: Full i18n frameworks with ICU message format, plurals, number formatting. Overkill for Phase 1 which has only static UI strings; adds bundle size and learning curve.
- URL-prefix-based i18n (`/en/form-scan/es`): Standard pattern but rejected per architecture decision — the QR code URLs are static and already printed, adding a language prefix would break existing codes or require redirects.
- Server-side only (SSR-detected language): Would prevent client-side language switching without a page reload, violating FR-008.

**Key findings**:
- `accept-language-parser` is a lightweight (2KB) library for parsing the `Accept-Language` header into a ranked list of locales.
- The language store pattern: writable Svelte store initialized from localStorage → browser detection → English fallback (priority chain per FR-007).
- English translations MUST be bundled inline (imported statically), not loaded dynamically, per FR-005a.
- Other languages can also be statically imported in Phase 1 (small total bundle) — dynamic imports can be added later if the string count grows significantly.
- RTL support for Arabic: set `dir="rtl"` on the `<html>` element reactively based on the current language's `dir` property.

---

## Research Task 3: EU-27 Country Code Validation

**Context**: The `[country_code]` route parameter must be validated against the EU-27 member states. Invalid or missing codes trigger an error page.

**Decision**: Static `Set<string>` of EU-27 ISO 3166-1 alpha-2 codes in a dedicated module (`lib/countries/eu27.ts`). Validation happens in the route's `+page.ts` load function.

**Rationale**: The EU-27 list is stable (last change was Brexit in 2020). A static set is the simplest validation — no API call, no database, instant.

**Alternatives considered**:
- External country validation library (e.g., `i18n-iso-countries`): Adds a dependency for something achievable with 27 hardcoded strings.
- Server-side validation in `+page.server.ts`: Would work but Phase 1 has no server-side needs; keeping it in `+page.ts` allows the page to be prerenderable in future.

**Key findings**:
- EU-27 members (post-Brexit): AT, BE, BG, HR, CY, CZ, DK, EE, FI, FR, DE, GR, HU, IE, IT, LV, LT, LU, MT, NL, PL, PT, RO, SK, SI, ES, SE.
- Case-insensitive matching: normalize to lowercase before lookup.
- On validation failure, the load function should return data indicating an error state, and the page component renders the error message — not a SvelteKit `error()` throw, which would show the generic error page instead of the branded error UI.

---

## Research Task 4: Vercel Deployment for Monorepo Sub-Package

**Context**: The monorepo has multiple packages but only `packages/triage-web` should be deployed to Vercel.

**Decision**: Configure the Vercel project with root directory set to `packages/triage-web`. Use `vercel.json` for any Vercel-specific configuration. CI/CD via Vercel's GitHub integration (automatic preview on PR, production on main).

**Rationale**: Vercel natively supports monorepo sub-directory deployments by setting the root directory in project settings. This is the simplest approach — no custom build scripts or monorepo tooling needed.

**Alternatives considered**:
- Turborepo build pipeline: Would add build orchestration overhead for a single deployable package.
- Custom GitHub Actions → `vercel deploy`: More control but duplicates what Vercel's GitHub integration provides for free.

**Key findings**:
- Vercel project settings: Set "Root Directory" to `packages/triage-web`.
- The `Install Command` should be `cd ../.. && pnpm install --frozen-lockfile` to install from the workspace root (pnpm-lock.yaml is at root).
- Build command: `pnpm build` (runs within the package context).
- Preview deployments are automatic for PRs; production deploys on push to main.
- `vercel.json` in the package root can configure headers, redirects, and framework settings.

---

## Research Task 5: WCAG 2.1 AA Compliance Strategy

**Context**: FR-015 requires WCAG 2.1 Level AA. The app targets mobile web with a language selector bottom sheet.

**Decision**: Semantic HTML + ARIA attributes where needed + vitest-axe for automated testing + manual keyboard navigation testing.

**Rationale**: The existing `packages/frontend` already uses `vitest-axe` for accessibility testing. Following the same pattern ensures consistency and leverages existing team knowledge.

**Alternatives considered**:
- Playwright + axe-core for integration-level accessibility testing: More comprehensive but overkill for Phase 1's two screens. Can be added later.
- Storybook accessibility addon: Would require introducing Storybook; not justified for Phase 1 scope.

**Key findings**:
- vitest-axe provides `toHaveNoViolations()` matcher for rendered component HTML.
- Key WCAG 2.1 AA requirements for this feature:
  - Color contrast ratio ≥ 4.5:1 for normal text, ≥ 3:1 for large text.
  - All interactive elements keyboard-accessible (language selector, CTA button).
  - Bottom sheet: trap focus when open, return focus on close, Escape to dismiss.
  - `lang` attribute on `<html>` must reflect current language.
  - `dir` attribute on `<html>` for RTL (Arabic).
  - All images have `alt` text; decorative icons use `aria-hidden="true"`.
- The bottom sheet language selector should use `role="dialog"` with `aria-modal="true"` and `aria-label`.

---

## Research Task 6: Language Persistence with localStorage Fallback

**Context**: FR-007 requires localStorage persistence with graceful degradation when unavailable (private browsing on some older browsers).

**Decision**: Try/catch wrapper around localStorage access. If it throws (or is null), fall back to in-memory storage for the session.

**Rationale**: The simplest approach — no external library needed. The try/catch pattern is well-established for handling Safari private browsing (older versions) and other restrictive environments.

**Alternatives considered**:
- `localforage` or `idb-keyval`: Adds IndexedDB fallback, but we only need a single string (language code). Overkill.
- Cookie-based persistence: Would work but cookies are sent with every request, adding unnecessary payload. Also more complex to manage expiry.

**Key findings**:
- Modern Safari private browsing (iOS 11+) no longer throws on localStorage; it works with a 5MB quota. The fallback is mainly for extremely old browsers or enterprise lockdown scenarios.
- Implementation pattern:
  ```typescript
  function safeGetItem(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeSetItem(key: string, value: string): void {
    try { localStorage.setItem(key, value); } catch { /* no-op */ }
  }
  ```
- The in-memory fallback just means the Svelte store holds the value for the session, but it won't survive a page reload — acceptable per spec.

---

## Research Task 7: Bottom Sheet UI Pattern for Language Selection

**Context**: FR-006 requires a bottom sheet overlay for language selection. Must be accessible, mobile-optimized, and support RTL.

**Decision**: Custom Svelte component using CSS transforms for slide-up animation, a backdrop overlay, and focus trapping. No external UI library.

**Rationale**: A bottom sheet is a straightforward component (overlay + positioned panel + animation). Adding a full component library (e.g., Skeleton, shadcn-svelte) for a single component violates YAGNI (Constitution Principle III). The existing `packages/frontend` uses plain CSS + Svelte scoped styles.

**Alternatives considered**:
- Skeleton UI / shadcn-svelte: Full component library for one component — excessive dependency.
- HTML `<dialog>` element: Good for modals but doesn't natively provide bottom-sheet positioning and slide-up animation. Can be used as the semantic base with CSS overrides.

**Key findings**:
- Use `<dialog>` as the semantic base for accessibility benefits (built-in focus management, Escape to close, `aria-modal`).
- CSS: `position: fixed; bottom: 0; width: 100%;` with `transform: translateY(100%)` → `translateY(0)` transition.
- Backdrop: `<dialog>::backdrop` pseudo-element for the overlay dimming.
- Focus management: `<dialog>` handles focus trapping natively when opened with `.showModal()`.
- Language list: `<ul>` with `<button>` elements for each language. Current language gets `aria-current="true"`.
- RTL: The bottom sheet layout works in RTL without changes since it's full-width and vertically positioned.
