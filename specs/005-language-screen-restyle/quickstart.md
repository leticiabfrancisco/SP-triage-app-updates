# Quickstart: Language Selection Screen Visual Restyle

**Feature**: `005-language-screen-restyle`  
**Date**: 2026-05-23

---

## What This Feature Does

Replaces all visual design tokens project-wide with Figma-sourced values, loads the Inter typeface via Google Fonts, and audits every Svelte component to ensure no orphaned or hard-coded style values remain. No application logic changes.

---

## Files Changed

| File | Change Type |
|---|---|
| `packages/frontend/src/app.css` | Add `@import` for Inter (Google Fonts) |
| `packages/frontend/src/lib/design-system/tokens.css` | Full token replacement; orphaned tokens removed |
| `packages/frontend/src/lib/design-system/Button.svelte` | Replace `--color-grey-700`, `--transition-fast` refs |
| `packages/frontend/src/lib/design-system/Card.svelte` | Audit (uses `--color-border` — value auto-updated via token) |
| `packages/frontend/src/lib/components/LanguageButton.svelte` | Primary Figma target restyle |
| `packages/frontend/src/lib/components/LanguageGrid.svelte` | Audit (no orphan refs found) |
| `packages/frontend/src/lib/components/CookieConsent.svelte` | Replace `--color-border` value auto, `--radius-sm` → `--radius-md`, `--transition-fast` inline |
| `packages/frontend/src/lib/components/GdprFooter.svelte` | Replace `--color-grey-400/700`, `--radius-sm`, `--transition-fast` |
| `packages/frontend/src/lib/components/ScanSuccess.svelte` | Audit |
| `packages/frontend/src/lib/components/ScanInstructions.svelte` | Audit |
| `packages/frontend/src/lib/components/ScanError.svelte` | Audit |
| `packages/frontend/src/lib/components/ScanAlreadyScanned.svelte` | Audit |
| `packages/frontend/src/lib/components/FormScanner.svelte` | Audit |
| `packages/frontend/src/routes/+layout.svelte` | Audit |
| `packages/frontend/src/routes/+page.svelte` | Replace `--color-border` value auto, `--color-grey-700` → `--color-text` |
| `packages/frontend/src/routes/[lang]/[process]/+page.svelte` | Audit |
| `packages/frontend/src/routes/error/+page.svelte` | Replace `--color-border` value auto, `--color-grey-700` → `--color-text` |

---

## Implementation Order

Work in this exact order to catch regressions as early as possible:

1. **`tokens.css`** — Replace all values; remove orphaned tokens. Run tests.
2. **`app.css`** — Add Google Fonts `@import` at top.
3. **`Button.svelte`** — Replace `--color-grey-700` → `--color-text`; `--transition-fast` → `150ms ease`.
4. **`GdprFooter.svelte`** — Replace `--color-grey-700` → `--color-text`; `--color-grey-400` usage → `--color-text` with `opacity: 0.6`; `--radius-sm` → `--radius-md`; `--transition-fast` → `150ms ease`.
5. **`CookieConsent.svelte`** — Replace `--radius-sm` → `--radius-md`; `--transition-fast` → `150ms ease`. (`--color-border` value auto-updated via token.)
6. **`+page.svelte`** — Replace `--color-grey-700` → `--color-text`. (`--color-border` auto-updated.)
7. **`error/+page.svelte`** — Replace `--color-grey-700` → `--color-text`. (`--color-border` auto-updated.)
8. **Audit all remaining components** — Confirm no orphaned or hard-coded colour/spacing/typography values in `ScanSuccess`, `ScanInstructions`, `ScanError`, `ScanAlreadyScanned`, `FormScanner`, `Card`, `LanguageButton`, `LanguageGrid`, `+layout.svelte`, `[lang]/[process]/+page.svelte`.
9. **Run all tests** — Confirm no regressions.

---

## Verification Checklist

### Language Selection Screen (Figma comparison)

- [ ] Background is `#fafafa`
- [ ] Language buttons display with `rgba(3,7,18,0.50)` border and `--radius-md` corners
- [ ] Button text uses Inter, `#18181b`
- [ ] Button hover inverts colours correctly
- [ ] Focus ring is visible and correctly styled
- [ ] 2-column grid on viewport < 480 px
- [ ] 4-column grid on viewport ≥ 480 px
- [ ] "Show more / fewer" toggle still functions
- [ ] RTL button layout correct

### All Screens (token audit)

Run the following check mentally (or via grep) on every modified Svelte file:

```bash
# Should return 0 matches in every <style> block after restyle:
grep -n "#[0-9a-fA-F]\{3,8\}\|rgba\?\|--color-grey\|--radius-sm\|--radius-lg\|--transition" \
  packages/frontend/src/**/*.svelte
```

Expected: only `tokens.css` contains raw colour values; all component `<style>` blocks use `var(--token-name)`.

### Regression

- [ ] All Vitest unit tests pass
- [ ] All Playwright integration tests pass
- [ ] No test files modified

---

## Token Quick Reference

| Token | Value | Use |
|---|---|---|
| `--color-background` | `#fafafa` | Page background |
| `--color-surface` | `#ffffff` | Card / dialog background |
| `--color-text` | `#18181b` | All body and label text |
| `--color-primary` | `#030712` | Primary interactive elements |
| `--color-border` | `rgba(3,7,18,.50)` | All borders |
| `--font-family` | `'Inter', system-ui, …` | All text |
| `--font-size-base` | `1rem` (16px) | Body text |
| `--font-size-lg` | `1.125rem` (18px) | Button labels |
| `--font-size-2xl` | `1.5rem` (24px) | Section headings |
| `--font-size-3xl` | `2rem` (32px) | Page headings |
| `--space-2` | `0.5rem` (8px) | Tight spacing |
| `--space-4` | `1rem` (16px) | Standard padding |
| `--space-8` | `2rem` (32px) | Section gaps |
| `--radius-md` | `0.5rem` (8px) | All rounded corners |
