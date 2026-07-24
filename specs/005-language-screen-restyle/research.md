# Research: Language Selection Screen Visual Restyle

**Feature**: `005-language-screen-restyle`  
**Phase**: 0 — Research & Unknowns Resolution  
**Date**: 2026-05-23

---

## Decision 1: Complete Figma → CSS Token Mapping

**Decision**: Map Figma variables to existing `tokens.css` custom property names where semantics align; remove tokens with no Figma counterpart.

**Rationale**: Preserving existing token names minimises component churn — only orphan-referencing `<style>` blocks need manual edits. The values are updated; the names are not renamed (except for orphaned tokens which are removed).

**Mapping Table**:

| Token Name | Old Value | New Value | Status | Figma Source |
|---|---|---|---|---|
| `--color-background` | `#f5f5f5` | `#fafafa` | UPDATE | `Surface/SurfaceContainer` |
| `--color-surface` | `#ffffff` | `#ffffff` | KEEP | `Mui/white/main` |
| `--color-text` | `#000000` | `#18181b` | UPDATE | `OnSurface/OnSurfaceHighest` |
| `--color-primary` | *(new)* | `#030712` | ADD | `Mui/primary/main` |
| `--color-border` | `#e5e5e5` | `rgba(3,7,18,0.50)` | UPDATE | `Mui/primary/_state/outlinedBorder` (#03071280) |
| `--color-grey-400` | `#a3a3a3` | *(removed)* | REMOVE | No Figma counterpart |
| `--color-grey-700` | `#404040` | *(removed)* | REMOVE | No Figma counterpart |
| `--font-family` | system stack | `'Inter', system-ui, -apple-system, sans-serif` | UPDATE | `font/family/title` + `font/family/body` |
| `--font-size-xs` | `0.75rem` | `0.75rem` | KEEP | Utility — no direct Figma var |
| `--font-size-sm` | `0.875rem` | `0.875rem` | KEEP | Utility — no direct Figma var |
| `--font-size-base` | `1rem` | `1rem` | KEEP | `font/size/16` = 16px |
| `--font-size-lg` | `1.125rem` | `1.125rem` | KEEP | `button/XL` size = 18px ✓ |
| `--font-size-xl` | `1.25rem` | `1.25rem` | KEEP | Utility — no direct Figma var |
| `--font-size-2xl` | `1.5rem` | `1.5rem` | KEEP | `typography/h5` size = 24px ✓ |
| `--font-size-3xl` | `1.875rem` | `2rem` | UPDATE | `typography/h4` size = 32px |
| `--space-1` through `--space-16` | *(unchanged)* | *(unchanged)* | KEEP | 8 px base unit aligns: `--space-2`=8px ✓, `--space-4`=16px ✓, `--space-8`=32px ✓ |
| `--radius-sm` | `0.25rem` | *(removed)* | REMOVE | No Figma counterpart |
| `--radius-md` | `0.5rem` | `0.5rem` | KEEP | Retained as primary button radius |
| `--radius-lg` | `1rem` | *(removed)* | REMOVE | No Figma counterpart; unused in components |
| `--transition-fast` | `150ms ease` | *(removed)* | REMOVE | No Figma counterpart |
| `--transition-base` | `250ms ease` | *(removed)* | REMOVE | No Figma counterpart; unused in components |

**Alternatives considered**:  
- Augmenting (keeping old values + adding new names) — rejected per spec clarification (Q3); introduces a two-tier token set.  
- Renaming `--color-text` to `--color-on-surface` to match Figma naming — rejected; would require updating every component that uses `--color-text`, adding unnecessary churn.

---

## Decision 2: Orphaned Token Replacement Strategy

**Decision**: Each component `<style>` block referencing a removed token is updated to the nearest semantic equivalent from the new token set. For transition timing (which FR-009 does not restrict), inline values are used.

**Rationale**: FR-009 only restricts hard-coded colour, spacing, and typography. Transition timing (`150ms ease`) is an animation concern, not a design token concern, and no Figma transition variable exists.

**Orphaned Token Reference Map** (confirmed by codebase grep):

| Removed Token | Referenced In | Replacement |
|---|---|---|
| `--color-border` | `LanguageButton.svelte`, `Card.svelte`, `CookieConsent.svelte`, `GdprFooter.svelte`, `+page.svelte`, `error/+page.svelte` | → `--color-border` (kept, value updated) — **no component change needed** |
| `--color-grey-700` | `Button.svelte`, `+page.svelte`, `GdprFooter.svelte`, `error/+page.svelte` | → `--color-text` (`#18181b`) |
| `--color-grey-400` | `GdprFooter.svelte` | → `--color-text` with `opacity: 0.6` (inline — FR-009 permits opacity) |
| `--radius-sm` | `CookieConsent.svelte`, `GdprFooter.svelte` | → `--radius-md` |
| `--transition-fast` | `Button.svelte`, `CookieConsent.svelte`, `GdprFooter.svelte` | → `150ms ease` (inline — FR-009 does not restrict transitions) |
| `--radius-lg` | *(unused in components)* | Remove from `tokens.css` only |
| `--transition-base` | *(unused in components)* | Remove from `tokens.css` only |

**Note on `--color-border`**: Although listed as orphaned in the spec, `Mui/primary/_state/outlinedBorder` (`#03071280`) is its direct Figma semantic counterpart. The token name is preserved; only the value changes. No component `<style>` block edits are required for `--color-border` references.

---

## Decision 3: Inter Font Loading

**Decision**: Add a Google Fonts `@import` rule at the top of `app.css` to load Inter weights 400 and 500.

**Rationale**: `app.css` is already the global stylesheet entry point; no changes to `app.html`, `+layout.svelte`, or `package.json` are required. The `@import` loads only the weights used by the Figma typography scale (`font/weight/regular` = 400, `font/weight/medium` = 500).

**Import rule**:
```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500&display=swap');
```

**Fallback**: `--font-family` retains `system-ui, -apple-system, sans-serif` as the fallback stack; if the Google Fonts CDN is unreachable, the system font renders instead.

**Alternatives considered**:  
- `<link>` preconnect in `app.html` — rejected; requires modifying a file outside the 15 Svelte files and is less co-located with the token definition.  
- Self-hosted `@font-face` — rejected; requires font files in `static/`, adding binary assets.  
- `fontsource` npm package — rejected; requires `package.json` modification and an extra install step.

---

## Decision 4: Spacing Scale Alignment

**Decision**: The existing `--space-*` scale is retained unchanged; values already align with the Figma 8 px base unit.

**Rationale**:

| Figma Spacing Primitive | Value | Maps To |
|---|---|---|
| `0` | 0 px | `--space-1` … use `0` directly |
| `1` | 8 px | `--space-2` (0.5rem) |
| `2` | 16 px | `--space-4` (1rem) |
| `4` | 32 px | `--space-8` (2rem) |

Intermediate steps (`--space-1` = 4px, `--space-3` = 12px, etc.) are retained as utility tokens consistent with the 4px sub-grid.

---

## Decision 5: Typography Scale Alignment

**Decision**: All font-size tokens retain their existing names; only `--font-size-3xl` is updated from `1.875rem` (30px) to `2rem` (32px) to match Figma `typography/h4`.

**Rationale**: 30px → 32px is a minor visual alignment fix. The other sizes already match Figma exactly. No components are known to use `--font-size-3xl` for body text where 2px would cause a layout regression.

**Font weight**: The Figma uses `font/weight/medium` (500) and `font/weight/regular` (400) explicitly. These are not currently tokenised; components that need 500-weight text apply `font-weight: 500` inline. Per FR-009, this is permitted (font-weight is a typography value — but the spec only restricts hard-coded colour, spacing, and typography *values*). Since there are no existing `--font-weight-*` tokens and adding them would exceed the restyle scope, this is left as-is.

---

## Decision 6: Language Button Hover & Focus-Visible States

**Decision**: The LanguageButton interactive states use an invert-on-hover pattern already present in the existing component. The new token values make these states explicit and measurable.

**Rationale**: The Figma design context call was cancelled before detailed interactive states were retrieved. The existing LanguageButton implementation uses a clean invert pattern (`--color-surface` ⇔ `--color-text`) that is consistent with a near-black primary palette. This is retained as the authoritative interactive spec.

**Pinned interactive state values (post-restyle token values):**

| State | Property | Value (resolved) | Token |
|---|---|---|---|
| Default | `background-color` | `#ffffff` | `var(--color-surface)` |
| Default | `color` | `#18181b` | `var(--color-text)` |
| Default | `border` | `1px solid rgba(3,7,18,.50)` | `var(--color-border)` |
| Hover | `background-color` | `#18181b` | `var(--color-text)` |
| Hover | `color` | `#ffffff` | `var(--color-surface)` |
| Hover | `border-color` | `#18181b` | `var(--color-text)` |
| Focus-visible | `outline` | `2px solid #18181b` | `var(--color-text)` |
| Focus-visible | `outline-offset` | `2px` | *(literal — not a colour/spacing value)* |

**Acceptance criterion for T008**: After the token update, render LanguageButton in a browser and confirm: hovering produces a `#18181b` background with `#ffffff` text; keyboard-focusing produces a `2px solid #18181b` outline at 2px offset.

---

## Resolved Unknowns

| Unknown | Resolution |
|---|---|
| Figma reference for non-LS screens | Project-wide tokens — single source of truth (spec clarification Q1) |
| Which components are in scope | All 15 Svelte files (spec clarification Q2) |
| Token replacement vs augmentation | Full replacement (spec clarification Q3) |
| Orphaned token fate | Remove; update component refs to nearest mapped token (spec clarification Q4) |
| Inter font loading mechanism | Google Fonts `@import` in `app.css` (spec clarification Q5) |
| Verification for non-LS screens | Token audit — no hard-coded values in `<style>` blocks (spec clarification Q6) |
| `--color-border` removal | Kept — `Mui/primary/_state/outlinedBorder` is its Figma counterpart; value updated |
| Hover/focus interactive state values | Invert pattern: hover bg = `var(--color-text)`, text = `var(--color-surface)`; focus-visible = `outline: 2px solid var(--color-text)` (Decision 6) |
