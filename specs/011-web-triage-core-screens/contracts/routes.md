# Route Contracts: Web Triage App — Phase 2 Core Flow Screens

**Feature**: 011-web-triage-core-screens | **Date**: 2026-07-17

All routes below are nested under the existing validated `[country_code]` segment (`specs/010-web-triage-app` already guarantees `country_code` is a valid, lowercased EU-27 code before any of these render). None of these routes call a backend API — all data comes from `flowStore` (client `sessionStorage`) and static placeholder modules.

## Routes

### `GET /form-scan/[country_code]/country-of-purchase`

**Purpose**: First new screen. Lets the shopper confirm/change the country of purchase, pre-filled from the route's `country_code`.

**Guard**: None — always reachable once `country_code` itself is valid (it is the first step in the new flow).

**Load function output** (`+page.ts`):
```typescript
{
  countryCode: string; // from parent route param, pre-fill source
}
```

**On Continue**: calls `flowStore.setCountryOfPurchase(selectedCode)`, then `goto('trip-details')`.

---

### `GET /form-scan/[country_code]/trip-details`

**Purpose**: Departure country / location / date collection.

**Guard**: Redirects to `country-of-purchase` (307) if `FlowState.countryOfPurchase` is `null` when read client-side (see `lib/flow/guards.ts`, Research Task 5). No guard runs during SSR (`browser` check) since `sessionStorage` isn't available server-side; the client-side load re-checks immediately on hydration.

**On Continue**: calls `flowStore.setDepartureDate(...)` (country/location already set incrementally as the shopper interacts with the two dropdowns), then `goto('instructions')`.

---

### `GET /form-scan/[country_code]/instructions`

**Purpose**: Displays the routing-decision-driven instructions content.

**Guard**: Redirects to `trip-details` (307) if trip details are incomplete (departure country, location, or date missing); redirects to `country-of-purchase` (307) if `countryOfPurchase` itself is also missing (guard checks earliest incomplete step first).

**Rendering**: Computes `RoutingDecision` (see `data-model.md`) from the current `FlowState` on every render — never cached/persisted.

---

## Step Guard Contract (`lib/flow/guards.ts`)

```typescript
type FlowStep = 'country-of-purchase' | 'trip-details' | 'instructions';

function getRedirectPath(
  countryCode: string,
  state: FlowState,
  currentStep: FlowStep
): string | null;
```

**Behavior**:
- Returns `null` when `currentStep` is reachable given `state` (no redirect needed).
- Returns the path (relative to `/form-scan/[country_code]/`) of the *earliest* incomplete step otherwise — e.g., landing directly on `instructions` with no `countryOfPurchase` set returns `'country-of-purchase'`, not `'trip-details'`.
- Pure function — no I/O, no SvelteKit imports — so it is unit-testable without mocking routing or storage.

---

## Flow Store Contract (`lib/stores/flowStore.ts`)

```typescript
export const flowState: Writable<FlowState>;

export function setCountryOfPurchase(code: string): void;
export function setDepartureCountry(code: string, manual: boolean): void;
export function setDepartureLocation(code: string | null): void;
export function setDepartureDate(isoDate: string): void;

// Pure, storage-only read (no Svelte store), for use in +page.ts load functions:
export function readFlowState(): FlowState;
```

**Behavior**:
- Every setter updates the in-memory `flowState` store AND persists the full `FlowState` object to `sessionStorage` (best-effort; failures are swallowed, matching `lib/i18n/store.ts`'s existing `safeSetItem` pattern).
- `setDepartureCountry(code, manual)`: when `manual` is `true`, sets `departureCountryManuallySet = true` and clears `departureLocation`. When `manual` is `false` (smart-default sync from `setCountryOfPurchase`), only applies if `departureCountryManuallySet` is currently `false`.
- `setCountryOfPurchase(code)`: sets `countryOfPurchase`; also calls the smart-default sync described above for `departureCountry`.
- `readFlowState()` is safe to call during SSR (returns the default/empty `FlowState` when `sessionStorage` is unavailable) and does not depend on the writable store being initialized.
