# Plan: Tax Free Shopper — Language Selection Shell

## Dependencies

This iteration builds directly on Iteration 1. The following must be in place before starting:

- `packages/api/src/services/jwt.service.ts` — `verifyToken()` function
- `packages/frontend/src/lib/design-system/tokens.css` — CSS custom properties
- `packages/frontend/src/lib/components/CookieConsent.svelte`
- `packages/frontend/src/lib/components/GdprFooter.svelte`
- `packages/frontend/src/routes/error/+page.svelte`
- `packages/frontend/src/routes/+layout.svelte`

---

## New Files

```
packages/
└── frontend/
    └── src/
        ├── lib/
        │   ├── i18n/
        │   │   ├── languages.ts         # Language definitions and ISO codes
        │   │   └── rtl.ts               # RTL language detection utility
        │   └── components/
        │       └── LanguageButton.svelte # Individual language selection button
        └── routes/
            ├── +page.server.ts          # Root route — token validation + redirect
            ├── +page.svelte             # Language selection page
            └── [lang]/
                └── [process]/
                    └── +page.server.ts  # Process route guard (validates lang + process)
```

---

## Language Definitions (`languages.ts`)

```typescript
export interface Language {
  code: string;       // ISO 639-1 (e.g. 'en', 'zh-Hans')
  label: string;      // Native script display name
  dir: 'ltr' | 'rtl';
  initial: boolean;   // Show in initial grid (true) or "show more" (false)
}

export const LANGUAGES: Language[] = [
  { code: 'en',      label: 'English',   dir: 'ltr', initial: true },
  { code: 'zh-Hans', label: '简体中文',   dir: 'ltr', initial: true },
  { code: 'zh-Hant', label: '繁體中文',   dir: 'ltr', initial: true },
  { code: 'ko',      label: '한국어',     dir: 'ltr', initial: true },
  { code: 'ar',      label: 'العربية',   dir: 'rtl', initial: true },
  { code: 'pt',      label: 'Português', dir: 'ltr', initial: true },
  { code: 'es',      label: 'Español',   dir: 'ltr', initial: true },
  { code: 'hi',      label: 'हिन्दी',      dir: 'ltr', initial: true },
  { code: 'fr',      label: 'Français',  dir: 'ltr', initial: false },
  { code: 'ja',      label: '日本語',     dir: 'ltr', initial: false },
];

export const VALID_PROCESSES = ['form-scan', 'kiosk-verification'] as const;
export type Process = typeof VALID_PROCESSES[number];
```

---

## RTL Utility (`rtl.ts`)

```typescript
export function isRtl(langCode: string): boolean {
  const RTL_CODES = ['ar', 'he', 'fa', 'ur'];
  return RTL_CODES.includes(langCode);
}
```

---

## Route: Root (`+page.server.ts`)

This is the entry point for all QR code scans.

```typescript
import { redirect, error } from '@sveltejs/kit';
import { verifyToken } from '$lib/jwt/validate';

export const load = async ({ url }) => {
  const token = url.searchParams.get('t');

  // No token — redirect to error
  if (!token) throw redirect(302, '/error');

  // Validate token server-side
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw redirect(302, '/error');
  }

  // Validate process is known
  if (!VALID_PROCESSES.includes(payload.process)) {
    throw redirect(302, '/error');
  }

  // Pass token and payload to page for language selection
  return { token, process: payload.process };
};
```

---

## Route: Language Selection Page (`+page.svelte`)

### Layout structure

```
Page (background: #F5F5F5)
├── Header
│   └── Planet logo (top, centred)
├── Main
│   ├── Heading: "Get your Tax Free form"
│   ├── Subheading: "Quick and easy refunds for international shoppers"
│   └── Card (background: #FFFFFF, border: 1px solid #E5E5E5, border-radius: var(--radius-lg))
│       ├── Globe icon + "Select your language" label
│       ├── Language grid (4 columns on tablet+, 2 columns on mobile)
│       │   └── LanguageButton × 8 (initial languages)
│       └── "Show more languages ▾" toggle
│           └── Language grid (hidden by default)
│               └── LanguageButton × 2 (French, Japanese)
└── Footer
    └── Planet wordmark (·P, bottom, centred)
    └── GdprFooter (links)
```

### On language button tap

```typescript
function selectLanguage(lang: Language) {
  // Set dir on document root for immediate RTL feedback
  document.documentElement.dir = lang.dir;
  // Navigate to process page preserving token
  goto(`/${lang.code}/${data.process}?t=${data.token}`);
}
```

---

## Route: Process Guard (`[lang]/[process]/+page.server.ts`)

Validates that the `lang` and `process` URL segments are valid before any process page renders. This guard is inherited by all process pages in iterations 3–5.

```typescript
export const load = async ({ params, url }) => {
  const { lang, process } = params;
  const token = url.searchParams.get('t');

  // Validate token
  if (!token) throw redirect(302, '/error');
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw redirect(302, '/error');
  }

  // Validate lang
  const language = LANGUAGES.find(l => l.code === lang);
  if (!language) throw redirect(302, '/error');

  // Validate process matches token
  if (payload.process !== process) throw redirect(302, '/error');
  if (!VALID_PROCESSES.includes(process)) throw redirect(302, '/error');

  // Set RTL direction
  const dir = language.dir;

  return { token, payload, language, dir };
};
```

---

## Component: LanguageButton (`LanguageButton.svelte`)

```svelte
<script lang="ts">
  export let language: Language;
  export let onClick: (lang: Language) => void;
</script>

<button
  class="language-btn"
  on:click={() => onClick(language)}
  aria-label="Select language: {language.label}"
  lang={language.code}
  dir={language.dir}
>
  {language.label}
</button>

<style>
  .language-btn {
    background: var(--color-white);
    border: 1px solid var(--color-grey-900);
    border-radius: var(--radius-md);
    padding: var(--space-3) var(--space-4);
    font-size: var(--font-size-base);
    font-family: var(--font-family-body);
    cursor: pointer;
    width: 100%;
    text-align: center;
    transition: background var(--transition-fast), color var(--transition-fast);
  }

  .language-btn:hover,
  .language-btn:focus-visible {
    background: var(--color-grey-900);
    color: var(--color-white);
    outline: 2px solid var(--color-grey-900);
    outline-offset: 2px;
  }
</style>
```

---

## Page Styles (key rules)

```css
/* Page */
.page {
  min-height: 100vh;
  background: var(--color-grey-100); /* #F5F5F5 */
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--space-8) var(--space-4);
}

/* Card */
.language-card {
  background: var(--color-white);
  border: 1px solid var(--color-grey-200);
  border-radius: var(--radius-lg);
  padding: var(--space-8);
  width: 100%;
  max-width: 600px;
}

/* Language grid */
.language-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-3);
}

@media (min-width: 480px) {
  .language-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

/* Heading */
.page-heading {
  font-size: var(--font-size-3xl);
  font-weight: 700;
  text-align: center;
  color: var(--color-black);
  margin-bottom: var(--space-2);
}

/* Subheading */
.page-subheading {
  font-size: var(--font-size-base);
  color: var(--color-grey-700);
  text-align: center;
  margin-bottom: var(--space-8);
}
```

---

## Updated File Structure (cumulative after Iteration 2)

```
packages/frontend/src/
├── lib/
│   ├── design-system/
│   │   ├── tokens.css
│   │   ├── Button.svelte
│   │   ├── Card.svelte
│   │   └── README.md
│   ├── i18n/
│   │   ├── languages.ts          ← NEW
│   │   └── rtl.ts                ← NEW
│   ├── components/
│   │   ├── CookieConsent.svelte
│   │   ├── GdprFooter.svelte
│   │   └── LanguageButton.svelte ← NEW
│   └── jwt/
│       └── validate.ts
└── routes/
    ├── +layout.svelte
    ├── +layout.server.ts
    ├── +page.server.ts           ← NEW (root route handler)
    ├── +page.svelte              ← NEW (language selection page)
    ├── error/
    │   └── +page.svelte
    └── [lang]/
        └── [process]/
            └── +page.server.ts   ← NEW (process route guard)
```

---

## Test Plan

### Unit Tests (Vitest)

**`languages.test.ts`**
- `LANGUAGES` contains exactly 10 entries
- Each language has a valid ISO code, label, dir, and initial flag
- 8 languages have `initial: true`
- Arabic has `dir: 'rtl'`
- All other languages have `dir: 'ltr'`

**`rtl.test.ts`**
- `isRtl('ar')` returns `true`
- `isRtl('en')` returns `false`
- `isRtl('zh-Hans')` returns `false`
- `isRtl('')` returns `false`

**`LanguageButton.test.ts`**
- Renders with the correct label text
- Fires `onClick` with the correct language object when clicked
- Has correct `lang` and `dir` attributes
- Is keyboard activatable (Enter key fires onClick)
- Has correct `aria-label`

**`+page.server.test.ts` (root route)**
- Redirects to `/error` when `t` param is absent
- Redirects to `/error` when token is expired
- Redirects to `/error` when token is tampered
- Redirects to `/error` when process in token is unrecognised
- Returns `{ token, process }` for a valid form-scan token
- Returns `{ token, process }` for a valid kiosk-verification token

**`[lang]/[process]/+page.server.test.ts`**
- Redirects to `/error` when token is missing
- Redirects to `/error` when lang param is not in LANGUAGES list
- Redirects to `/error` when process param does not match token payload
- Returns correct `{ token, payload, language, dir }` for valid inputs
- Returns `dir: 'rtl'` for Arabic

### Integration Tests (Supertest / SvelteKit test utils)

**`language-selection.integration.test.ts`**
- `GET /?t={valid_form_scan_token}` returns 200 with language selection page HTML
- `GET /` with no token returns 302 redirect to `/error`
- `GET /?t={expired_token}` returns 302 redirect to `/error`
- `GET /?t={tampered_token}` returns 302 redirect to `/error`
- `GET /?t={unknown_process_token}` returns 302 redirect to `/error`
- `GET /en/form-scan?t={valid_token}` returns 200 (process guard passes)
- `GET /xx/form-scan?t={valid_token}` returns 302 redirect to `/error` (invalid lang)
- `GET /en/unknown-process?t={valid_token}` returns 302 redirect to `/error`

---

## Implementation Notes

- The `verifyToken` function imported in `+page.server.ts` must be the **server-side** version from `$lib/jwt/validate.ts` that calls the API — not a client-side decode. In SvelteKit, `+page.server.ts` runs only on the server, so the JWT secret is never exposed to the browser.
- The "Show more languages" toggle is implemented with a Svelte `let showMore = false` boolean and a conditional render — no JavaScript framework needed.
- The globe icon can be a simple Unicode character (🌐) or an inline SVG — keep it simple.
- The `·P` Planet wordmark at the bottom is a text element styled with the design tokens — not an image in this iteration (image asset can be swapped in later).
- `goto()` from `$app/navigation` is used for client-side navigation after language selection — this preserves SvelteKit's routing lifecycle.
- The `dir` attribute on `<html>` must be set before navigation so the RTL layout is applied immediately. Use `document.documentElement.setAttribute('dir', lang.dir)` in the click handler before calling `goto()`.
- Do not use `<a href>` for language buttons — use `<button>` with `on:click` to ensure the `dir` attribute is set before navigation.
