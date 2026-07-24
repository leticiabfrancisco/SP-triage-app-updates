# Design System

Planet brand design tokens and base UI components for the Tax Free Shopper platform.

## Tokens (`tokens.css`)

Import once in `app.css` — all custom properties are then globally available.

### Colour

| Token | Value | Usage |
|-------|-------|-------|
| `--color-background` | `#F5F5F5` | Page background |
| `--color-surface` | `#FFFFFF` | Card / surface backgrounds |
| `--color-text` | `#000000` | Primary text |
| `--color-border` | `#E5E5E5` | Borders and dividers |
| `--color-grey-700` | `#404040` | Button hover state |

### Typography

System sans-serif stack — no web font dependency.

```css
font-family: var(--font-family);
font-size: var(--font-size-base); /* 1rem */
```

### Spacing

`--space-1` (0.25rem) through `--space-16` (4rem).

### Border radius

`--radius-sm` `--radius-md` `--radius-lg`

## Components

### Button

```svelte
<Button label="Accept" variant="primary" on:click={handler} />
<Button label="Decline" variant="secondary" />
<Button label="Disabled" disabled />
```

Props: `label: string`, `variant: 'primary' | 'secondary'` (default `'primary'`), `disabled: boolean`.

Keyboard: fully operable via Tab + Enter/Space. Focus ring visible via `:focus-visible`.

### Card

```svelte
<Card>
  <p>Any slot content here</p>
</Card>
```

No props. Accepts a default slot. Applies `--color-surface` background, `--color-border` border,
`--radius-md` corner radius, and `--space-6` padding on all sides.

## WCAG 2.1 AA

- `--color-text` (#000000) on `--color-surface` (#FFFFFF): contrast ratio 21:1 ✓
- `--color-surface` (#FFFFFF) on `--color-text` (#000000): contrast ratio 21:1 ✓
- All interactive elements expose `:focus-visible` outline with ≥3px offset.
