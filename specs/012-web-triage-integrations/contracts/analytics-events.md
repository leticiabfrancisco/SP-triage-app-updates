# Contract: Analytics Events (PostHog)

## Fail-safe capture wrapper (`lib/analytics/track.ts`)

```ts
export function track(eventName: FlowEventName, properties?: Record<string, string>): void;
```
- MUST be the *only* call site in the app that touches `posthog.capture(...)` — screen components call `track(...)`, never the PostHog SDK directly (Single Responsibility / testability).
- MUST catch any synchronous throw from the underlying SDK (e.g. blocked by an ad blocker causing the SDK object to be unusable) and swallow it — no error propagates to the caller (FR-055, SC-022).
- MUST no-op (not throw, not queue) if `posthogClient.ts` never finished initializing (e.g. script load blocked).
- MUST be safe to call during SSR (no-ops there; analytics is a browser-only concern) so screen components don't need their own `browser` guards for this.

## Event catalogue (`lib/analytics/events.ts`) — FR-053

| Event name | Fired when | Properties | Notes |
|---|---|---|---|
| `welcome_viewed` | Welcome screen (`/form-scan/[country_code]`) mounts | `{ countryCode }` | First funnel step |
| `language_selected` | Shopper changes language via `LanguageSheet.svelte` | `{ lang }` | May fire multiple times per session |
| `country_of_purchase_selected` | Continue pressed on Country of Purchase screen | `{ countryCode }` | |
| `trip_details_submitted` | Continue pressed on Trip Details screen | `{ departureCountry, departureCountrySource }` | `departureCountrySource` is the cascade's `source` (data-model.md `Detected Departure Country`) — internal/debug context only, not shopper-identifying |
| `instructions_viewed` | Instructions screen mounts | `{ }` | Marks funnel completion reach-point |
| `routing_outcome_reached` | Instructions screen mounts (fired alongside `instructions_viewed`) | `{ outcome: 'digital-customs' \| 'send-to-planet' }` | Satisfies FR-054 |

**Contract rules**:
- No event's `properties` MAY include name, exact address, or payment details (FR-056) — the table above is exhaustive; adding a new property to an existing event or a new event requires updating this contract file first (Deliberate Design, Constitution V).
- No event MUST include any explicit user/distinct identifier property — identity is handled entirely by PostHog's own anonymous, memory-persisted ID (research.md Decision 6), never as an event property.

## Client init contract (`lib/analytics/posthogClient.ts`)

```ts
export function initAnalytics(): void; // idempotent, browser-only, called once from root +layout.svelte
```
- MUST only run when `browser` is `true` (SvelteKit `$app/environment`).
- MUST call `posthog.init(PUBLIC_POSTHOG_KEY, { api_host: PUBLIC_POSTHOG_HOST, persistence: 'memory', autocapture: false, capture_pageview: false, disable_session_recording: true })`.
- MUST NOT call `posthog.identify(...)` anywhere in this codebase.
- `PUBLIC_POSTHOG_KEY` / `PUBLIC_POSTHOG_HOST` are SvelteKit public env vars (safe to expose client-side, same as any `posthog-js` project token).
