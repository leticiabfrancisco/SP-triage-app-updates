# Phase 1 Data Model: Instructions Screen Fixes & Polish

No new persisted entities and no backend/API changes. This feature only changes how two existing content shapes (`CustomsApprovalStep`, `RoutingOutcomeContent`, both introduced in `specs/012-web-triage-integrations/data-model.md`) are **processed before rendering**, plus one purely presentational addition. The underlying Keystatic schema (`keystatic.config.ts`) is unchanged — `animationPath` stays a free-text field; `.lottie` vs Lottie-JSON is inferred at render time from the file extension already present in that string.

## Sanitized Rich-Text Field (behavioral change, not a new type)

Applies to: `CustomsApprovalStep.heading`, `CustomsApprovalStep.description`, `RoutingOutcomeContent.heading`, `RoutingOutcomeContent.body` (all `Record<string, string>`, unchanged shape).

| Aspect | Before (012) | After (013) |
|---|---|---|
| Content trust | Rendered via `{localizeContent(...)}` (Svelte auto-escapes) | Sanitized once server-side via `sanitizeHtml()` (see `contracts/sanitization-allowlist.md`) inside `mapStep`/`mapEntry`, then rendered via `{@html localizeContent(...)}` |
| Allowed markup | None (all rendered as literal text) | `<strong>`, `<b>`, `<em>`, `<i>`, `<br>` only, no attributes (FR-003) |
| Unsafe/unsupported markup | N/A | Stripped entirely; surrounding plain text preserved (FR-004, Edge Case: mixed supported/unsupported tags) |

**Validation rule**: Sanitization MUST run exactly once, at the point content is mapped from the raw CMS/Keystatic entry (`mapStep`/`mapEntry`) — not at render time and not more than once per fetch (avoids double-escaping and redundant work on every reactive re-render).

## Animation Reference (behavioral change to `CustomsApprovalStep.animationPath`)

| Field | Type | Notes |
|---|---|---|
| `animationPath` | `string \| undefined` (unchanged) | Format now inferred from the path's file extension: `.lottie` → dotLottie bundle (rendered by new `DotLottieBlock.svelte`); anything else (existing `.json` content) → existing Lottie-JSON player (`LottieBlock.svelte`, unchanged). No schema/type change — purely a rendering-dispatch rule (FR-007a/FR-007b). |

## PlaceholderBox (new, presentation-only — not CMS content)

Not a content entity; a UI state. Rendered whenever an animation or image fails to load, in place of that asset, matching its intended `width`/`height` so layout does not shift (FR-007/FR-007c).

```ts
// Props (PlaceholderBox.svelte)
interface PlaceholderBoxProps {
  width: number;   // px, matches the failed asset's intended width
  height: number;  // px, matches the failed asset's intended height
  label?: string;  // optional aria-label / accessible description
}
```

**State transitions** (per asset slot, e.g. one `CustomsApprovalStep`'s animation):
1. `loading` → attempt animation (`.json` via `lottie-web` or `.lottie` via `@dotlottie/dotlottie-web`)
2. On animation `data_failed`/load error → `fallback-image` (if `fallbackSrc`/`imageSrc` is set) → attempt to load that `<img>`
3. On fallback image `error`, or if no fallback was configured → `placeholder` (terminal state; renders `PlaceholderBox`)

The same 3-state cascade applies independently to plain reference/step images (skipping step 1, starting at step 2's image-load attempt) per FR-007c.

## FlowState (no shape change, new consumer)

`lib/stores/flowStore.ts`'s existing `FlowState`/`resetFlowState()` (from `010-web-triage-app`) is unchanged. This feature adds a new **caller** of the already-existing `resetFlowState()` (the Instructions screen's new "Start Again" button, FR-002) — no new fields, no new persistence key.
