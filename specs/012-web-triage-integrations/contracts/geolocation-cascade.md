# Contract: Departure Country Geolocation Cascade

## Pure resolver signature (`lib/geolocation/cascade.ts`)

```ts
export type CascadeSource = 'session' | 'server-ip' | 'device' | 'country-of-purchase';

export interface CascadeInput {
  sessionDepartureCountry: string | null;   // FlowState.departureCountry when NOT manually set is ignored by caller
  sessionManuallySet: boolean;              // FlowState.departureCountryManuallySet
  serverIpCountry: string | null;           // from serverGeolocation.server.ts, already EU-27-filtered or null
  deviceCountry: string | null;             // from browserGeolocation.ts, already EU-27-filtered or null
  countryOfPurchase: string;                // FlowState.countryOfPurchase (Phase 2 fallback, always present by guard)
}

export interface CascadeResult {
  countryCode: string;
  source: CascadeSource;
}

export function resolveDepartureCountry(input: CascadeInput): CascadeResult;
```

**Contract rules** (FR-049, FR-051, FR-052):
1. If `sessionManuallySet` is `true`, return `{ countryCode: sessionDepartureCountry, source: 'session' }` immediately — no other input is consulted.
2. Else if `serverIpCountry` is a non-null EU-27 code, return `{ countryCode: serverIpCountry, source: 'server-ip' }`.
3. Else if `deviceCountry` is a non-null EU-27 code, return `{ countryCode: deviceCountry, source: 'device' }`.
4. Else return `{ countryCode: countryOfPurchase, source: 'country-of-purchase' }`.
5. Pure function — no I/O, no timers, no SvelteKit imports (same testability bar as existing `lib/flow/guards.ts` and `lib/trip/routing.ts`).

## Server-side adapter (`lib/geolocation/serverGeolocation.server.ts`)

```ts
export function detectServerCountry(request: Request): string | null;
```
- MUST use `geolocation(request)` from `@vercel/functions` (research.md Decision 4).
- MUST lowercase and validate the result against `lib/countries/eu27.ts`'s `isValidEU27`; return `null` if missing or not EU-27.
- MUST NOT throw — any error is caught and treated as `null` (falls through the cascade).
- Called from `routes/form-scan/[country_code]/trip-details/+page.server.ts`'s `load()`.

## Browser adapter (`lib/geolocation/browserGeolocation.ts`)

```ts
export async function detectDeviceCountry(timeoutMs?: number): Promise<string | null>;
```
- MUST wrap `navigator.geolocation.getCurrentPosition()` in a `Promise` with a short timeout (e.g. 3000ms) so a slow/unanswered permission prompt cannot delay the cascade beyond a bounded window (SC-020).
- On success, MUST reverse-geocode the returned `{ latitude, longitude }` via a single client-side call (research.md Decision 5) and extract/validate an EU-27 country code.
- MUST resolve to `null` (never reject/throw) on: permission denial, timeout, `navigator.geolocation` unavailable (non-browser/unsupported), reverse-geocode network failure, or a non-EU-27 result.
- MUST only be invoked from browser code (guarded by SvelteKit's `browser` check), never during SSR.

## Wiring contract (Trip Details screen)

- `trip-details/+page.server.ts` `load()` returns `{ countryCode, serverDetectedCountry }` (server-ip step only — device step can't run server-side).
- `TripDetailsScreen.svelte`, on mount (client-only), calls `detectDeviceCountry()` and then calls `resolveDepartureCountry()` with the combined inputs to compute the initial default — but only applies it to `flowStore` if `!flowState.departureCountryManuallySet` at the time the result resolves (a shopper who manually picks a country while the device lookup is still in flight MUST NOT be overridden when it resolves late — re-derived from FR-052).
- The screen MUST render immediately with whatever default is available synchronously (session choice, or `serverDetectedCountry`, or country-of-purchase) and MAY silently upgrade the pre-filled value if the async device-based result arrives before the shopper has interacted with the field (Edge Case, SC-020: never blocks/waits).
