# Data Model: Design Token Schema

**Feature**: `005-language-screen-restyle`  
**Phase**: 1 — Design  
**Date**: 2026-05-23

---

## Overview

There is no application data model change in this feature. The only "entities" are the CSS design tokens, which constitute the system's visual contract. This file documents the authoritative post-restyle token schema for `tokens.css`.

---

## Entity: Design Token

A design token is a named CSS custom property defined in `tokens.css` and consumed by component `<style>` blocks. It has exactly one authoritative value in the `:root` scope.

### Post-Restyle `tokens.css` Schema

```css
:root {
  /* ─── Colour ────────────────────────────────── */
  --color-background: #fafafa;          /* Surface/SurfaceContainer */
  --color-surface:    #ffffff;          /* Mui/white/main */
  --color-text:       #18181b;          /* OnSurface/OnSurfaceHighest */
  --color-primary:    #030712;          /* Mui/primary/main */
  --color-border:     rgba(3,7,18,.50); /* Mui/primary/_state/outlinedBorder */

  /* ─── Typography ─────────────────────────────── */
  --font-family:     'Inter', system-ui, -apple-system, sans-serif;
  --font-size-xs:    0.75rem;   /* 12px — utility */
  --font-size-sm:    0.875rem;  /* 14px — utility */
  --font-size-base:  1rem;      /* 16px — font/size/16 */
  --font-size-lg:    1.125rem;  /* 18px — button/XL */
  --font-size-xl:    1.25rem;   /* 20px — utility */
  --font-size-2xl:   1.5rem;    /* 24px — typography/h5 */
  --font-size-3xl:   2rem;      /* 32px — typography/h4 (updated from 1.875rem) */

  /* ─── Spacing (8px base unit) ────────────────── */
  --space-1:  0.25rem;   /* 4px */
  --space-2:  0.5rem;    /* 8px  — Figma spacing[1] */
  --space-3:  0.75rem;   /* 12px */
  --space-4:  1rem;      /* 16px — Figma spacing[2] */
  --space-6:  1.5rem;    /* 24px */
  --space-8:  2rem;      /* 32px — Figma spacing[4] */
  --space-12: 3rem;      /* 48px */
  --space-16: 4rem;      /* 64px */

  /* ─── Border Radius ──────────────────────────── */
  --radius-md: 0.5rem;   /* 8px — primary button / card radius */
}
```

### Removed Tokens (breaking changes)

Components referencing these tokens **must** be updated before deployment:

| Removed Token | Was Used In | Replacement |
|---|---|---|
| `--color-grey-700` | `Button.svelte`, `+page.svelte`, `GdprFooter.svelte`, `error/+page.svelte` | `--color-text` |
| `--color-grey-400` | `GdprFooter.svelte` | `--color-text` + `opacity: 0.6` |
| `--radius-sm` | `CookieConsent.svelte`, `GdprFooter.svelte` | `--radius-md` |
| `--transition-fast` | `Button.svelte`, `CookieConsent.svelte`, `GdprFooter.svelte` | `150ms ease` (inline) |
| `--radius-lg` | *(unused)* | — |
| `--transition-base` | *(unused)* | — |

### New Tokens Added

| New Token | Value | Figma Source |
|---|---|---|
| `--color-primary` | `#030712` | `Mui/primary/main` |

### Token Validation Rules

- Every token MUST be defined exactly once in `:root` in `tokens.css`.
- No component `<style>` block may declare a token (only consume via `var(--token-name)`).
- Token values MUST be raw CSS values (hex, rgba, rem, etc.) — no `var()` references inside `tokens.css`.
- Colour tokens use lowercase hex or `rgba()`.
- Size tokens use `rem` units.
