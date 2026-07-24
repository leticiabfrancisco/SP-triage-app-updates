# Research: Web Triage App — Phase 2 Core Flow Screens

**Feature**: 011-web-triage-core-screens | **Date**: 2026-07-17

## Research Task 1: Date Picker Implementation

**Context**: Trip Details needs a departure date picker restricted to today → +12 months, fully keyboard-operable and accessible (FR-033, FR-043).

**Decision**: Native `<input type="date">` with `min`/`max` attributes computed from the current date, wrapped in a small `DatePicker.svelte` component that exposes a labelled, bindable value.

**Rationale**: Native date inputs get keyboard operation, screen-reader labelling, and OS-level date affordances for free — zero extra dependency, zero custom a11y work to replicate. Constitution Principle III (Simplicity) rejects building/adopting a calendar widget when the browser primitive already satisfies every functional requirement.

**Alternatives considered**:
- Custom calendar widget (e.g., hand-rolled grid or a library like `flatpickr`/`svelte-calendar`): more visual control, but adds a dependency and bespoke keyboard/ARIA logic purely to replicate what `<input type="date">` already provides. Rejected — no functional requirement demands custom visuals.
- Two/three separate day/month/year `<select>` elements: fully custom-stylable and keyboard-friendly, but more code to validate ranges and worse UX than a native picker. Rejected as unnecessary complexity.

**Key findings**:
- `min`/`max` on `<input type="date">` are plain `YYYY-MM-DD` strings; "+12 months" is computed once per render (today's date), not stored.
- Value is bound as an ISO date string (`YYYY-MM-DD`), which is exactly what `FlowState.departureDate` needs for storage/serialization.

---

## Research Task 2: Lottie Animation Rendering + Reduced-Motion / Failure Fallback

**Context**: The Instructions screen must show a Lottie animation per path, reserve layout space in advance, and fall back to a static image when `prefers-reduced-motion: reduce` is set or the asset fails to load (FR-037, FR-038, Edge Cases).

**Decision**: Add the `lottie-web` package (direct `lottie.loadAnimation()` API, no Svelte wrapper) inside a single `LottieBlock.svelte` component that: (1) reserves a fixed-size container up front, (2) checks `window.matchMedia('(prefers-reduced-motion: reduce)')` before attempting to load the animation, (3) renders the static fallback `<img>` immediately if reduced-motion is set, and (4) catches `loadAnimation` errors / listens for the animation's `data_failed` event to swap to the same fallback image on network failure.

**Rationale**: `lottie-web` is the reference renderer for Lottie JSON and needs no framework-specific wrapper — a single reusable component around its imperative API is enough (Simplicity). A wrapper library (`svelte-lottie-player`, a web-component-based player) would add an extra dependency layer and its own bundle weight for behavior we can implement directly in ~40 lines.

**Alternatives considered**:
- Skip real Lottie rendering and use only a static image/GIF this phase: rejected — the spec explicitly requires exercising the reduced-motion and asset-failure fallback behavior (US3 AC5, Edge Cases), which needs a real animation renderer to test against, even with placeholder art.
- `svelte-lottie-player` (web component wrapper): heavier dependency, less direct control over the failure/fallback event wiring than calling `lottie-web` directly.

**Key findings**:
- The fallback `<img>` and the Lottie container occupy the same reserved space (fixed `width`/`height` on the wrapping element) so swapping between them never shifts layout.
- `lottie-web` supports both eager and lazy import; importing it only inside `LottieBlock.svelte` keeps it out of the initial bundle for the welcome/country/trip-details screens.

---

## Research Task 3: Session-Scoped Flow State Persistence

**Context**: Country of purchase, trip details, and derived selections must survive back-navigation and same-tab reloads (FR-039), but must NOT persist across a closed tab / new visit (Edge Cases) — unlike the Phase 1 language preference, which persists long-term in `localStorage`.

**Decision**: A new `lib/stores/flowStore.ts` writable store backed by `sessionStorage` (key `triage-web-flow`), following the same safe-read/safe-write try/catch pattern already used by `lib/i18n/store.ts` for `localStorage`.

**Rationale**: `sessionStorage` is scoped to the tab and cleared when the tab closes, which is exactly the persistence boundary Edge Cases describes ("re-scanning the QR code after closing the tab restarts the flow"), with no custom expiry logic needed. Reusing the existing safe-storage pattern keeps the new store consistent with the established codebase convention.

**Alternatives considered**:
- `localStorage` (like the language preference): would incorrectly persist trip details across closed-tab visits, contradicting the Edge Cases resolution. Rejected.
- In-memory store only (no storage): would not survive a same-session reload, violating FR-039 and Edge Cases ("shopper reloads the browser mid-flow"). Rejected.

**Key findings**:
- `FlowState` is small (5 primitive fields), so the entire object is serialized as one JSON blob under a single `sessionStorage` key — no need for per-field keys.
- A pure `readFlowState()` helper (no Svelte store dependency) is exported alongside the writable store so `+page.ts` load functions can read the same state for step-completion guards without importing Svelte reactivity into a universal load function.

---

## Research Task 4: Country Name Localization & Translation File Size

**Context**: Dropdowns need EU-27 country names localized into 7 languages (FR-027), and all new UI text must come from translation modules (FR-042) — but Constitution Principle IV caps every source file at 150 lines. Phase 1's `en.ts` (~34 lines) would grow past that limit if country names, location names, and the new screens' strings were all appended to the existing per-language files.

**Decision**: Two changes:
1. Split each language's UI-string bundle into per-domain files re-exported from a barrel, e.g. `translations/en/{common,welcome,countryOfPurchase,tripDetails,instructions}.ts` + `translations/en/index.ts` merging them into the existing `TranslationBundle` shape (no change to the public `en`/`fr`/... export names or the `t` store consumer API).
2. Put EU-27 country display names in a dedicated `lib/countries/names.ts` module — `Record<languageCode, Record<eu27Code, string>>` — separate from the `TranslationKey` union, since it is a flat lookup table (not paired UI copy) and keeping it separate avoids a 27-member explosion of the `TranslationKey` type.

**Rationale**: Splitting by domain keeps every file under the 150-line cap and preserves Single Responsibility (each file owns one screen's copy). Country names are structurally a lookup table, not narrative UI copy, so a dedicated typed map is a cleaner fit than 27 more `TranslationKey` entries.

**Alternatives considered**:
- Keep one file per language and let it grow past 150 lines: violates Constitution Principle IV directly. Rejected.
- Pull country names from an external i18n-country-names package: rejected in Phase 1 research already (Research Task 3 there) for the same reason — unnecessary dependency for 27 static strings we must localize into exactly 7 languages anyway (no library covers our exact language set for free).

**Key findings**:
- The barrel `index.ts` per language re-exports a merged object typed as `TranslationBundle`, so `lib/i18n/store.ts`'s `bundles` map and the `$t['key']` consumer syntax in components do not change.
- Departure Location display names are similarly small per-location maps (`Record<languageCode,string>`) co-located in `lib/trip/locations.ts` with the rest of that placeholder data, for the same "lookup table, not narrative copy" reason.

---

## Research Task 5: Step Guards & In-Screen Back Navigation

**Context**: Direct URL access to a later screen without completing earlier ones must redirect to the earliest incomplete screen (FR-040), and each new screen needs an explicit in-screen back control in addition to browser back (FR-039a, clarification 3).

**Decision**: A pure `lib/flow/guards.ts` function `getRedirectPath(countryCode, flowState, currentStep): string | null` encodes the step order (`country-of-purchase` → `trip-details` → `instructions`) and returns the earliest incomplete step's path, or `null` if the current step is reachable. Each new route's universal `+page.ts` calls this (guarded by `browser` from `$app/environment`, mirroring the SSR-safe pattern already used for `localStorage`) and `throw redirect(307, path)` when a redirect target is returned. The in-screen back control is a small shared `BackButton.svelte` that calls `history.back()`, reusing native browser history rather than hand-rolling a step stack.

**Rationale**: A pure function is trivially unit-testable without mounting any component or mocking SvelteKit's router, matching Constitution Principle II (tests before code). Using `+page.ts` (universal load) rather than `+page.server.ts` keeps the guard entirely client-capable, consistent with this feature having no backend. `history.back()` reuses the same URL stack the browser back button already manipulates, so "in-screen back" and "browser back" are guaranteed to behave identically (no divergent custom navigation stack to keep in sync).

**Alternatives considered**:
- Guard logic duplicated inline in each `+page.ts`: works but violates SRP/DRY across three near-identical files. Rejected in favor of one shared pure function.
- Custom in-app navigation stack (push/pop step history in the store) for the back button: adds a second source of truth alongside the browser's own history stack; risks the two disagreeing. Rejected — `history.back()` is simpler and sufficient since all flow screens are real routes.
