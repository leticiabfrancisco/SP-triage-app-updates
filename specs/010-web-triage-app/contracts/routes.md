# Route Contracts: Web Triage App — Phase 1

**Feature**: 010-web-triage-app | **Date**: 2026-07-16

## Routes

### `GET /form-scan/[country_code]`

**Purpose**: Entry point for the shopper triage flow. Renders the welcome screen for a valid EU-27 country, or an error screen for invalid/missing codes.

**Route parameter**:
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `country_code` | `string` | Yes | 2-letter ISO 3166-1 alpha-2 code (case-insensitive) |

**Load function output** (`+page.ts`):

```typescript
// Valid country code
{
  countryCode: string;   // Normalized lowercase EU-27 code (e.g., 'es')
  valid: true;
}

// Invalid or missing country code
{
  countryCode: string | undefined;
  valid: false;
}
```

**Rendered states**:

| Condition | Screen | Status |
|-----------|--------|--------|
| `country_code` in EU-27 | Welcome screen with branding, steps, CTA | 200 |
| `country_code` not in EU-27 | Error: "This link is invalid" | 200 (soft error) |
| `country_code` missing (`/form-scan/`) | Error: "This link is invalid" (same branded error) | 200 (soft error) |

**Note**: Invalid or missing country codes return a 200 with a branded error UI rather than a SvelteKit `error()` throw, so the shopper sees the Planet-branded error message instead of a generic error page. A catch-all `+page.ts` at `/form-scan/` handles the missing-parameter case.

---

## i18n Contract

### Language Detection

**Input**: Browser `navigator.languages` array (client-side).

**Algorithm**:
1. Read localStorage key `triage-web-lang`. If present and in supported set → use it.
2. Iterate `navigator.languages`, for each entry:
   - Normalize to base code (e.g., `'en-US'` → `'en'`).
   - If base code is in supported set → use it.
3. Fallback to `'en'`.

**Output**: A `SupportedLanguage.code` string.

### Supported Languages (Phase 1)

| Code | Native Name | Direction |
|------|-------------|-----------|
| `en` | English | LTR |
| `fr` | Français | LTR |
| `de` | Deutsch | LTR |
| `es` | Español | LTR |
| `it` | Italiano | LTR |
| `pt` | Português | LTR |
| `ar` | العربية | RTL |

### localStorage Key

| Key | Value | Description |
|-----|-------|-------------|
| `triage-web-lang` | Language code string (e.g., `'fr'`) | Persisted language selection |

**Namespaced** with `triage-web-` prefix to avoid collision with `packages/frontend` which may use the same browser localStorage domain.

---

## Translation File Contract

Each translation file exports a `Record<TranslationKey, string>` covering all UI strings.

**Required keys** (Phase 1):

| Key | Example (English) |
|-----|-------------------|
| `welcome.heading` | "Get ready to complete your Tax Free refund" |
| `welcome.subtitle` | "Just 3 quick steps. We'll guide you through everything." |
| `welcome.step1` | "Where you shopped" |
| `welcome.step2` | "Your departure details" |
| `welcome.step3` | "Your next steps" |
| `welcome.cta` | "Start" |
| `header.logo_alt` | "Shopper Portal from Planet" |
| `language.select` | "Language" |
| `language.sheet_title` | "Select language" |
| `error.invalid_link.title` | "This link is invalid" |
| `error.invalid_link.message` | "The link you followed doesn't match a supported country." |
| `error.invalid_link.guidance` | "Please contact the retailer for a valid link." |

**Type safety**: A shared `TranslationKey` union type ensures all bundles have identical key sets at compile time.

---

## Component Contracts

### Header

**Props**:
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `onLanguageClick` | `() => void` | Yes | Callback when language button is tapped |

**Renders**: Planet/Shopper Portal logo, language selector button.

### LanguageSheet

**Props**:
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `open` | `boolean` | Yes | Whether the sheet is visible |
| `currentLang` | `string` | Yes | Currently selected language code |
| `onSelect` | `(code: string) => void` | Yes | Callback when a language is chosen |
| `onClose` | `() => void` | Yes | Callback to close the sheet |

**Accessibility**: `role="dialog"`, `aria-modal="true"`, focus trapped when open, Escape to close.

### WelcomeScreen

**Props**:
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `countryCode` | `string` | Yes | Validated EU-27 country code |

**Renders**: Heading, subtitle, 3 benefit steps with icons, CTA button.
