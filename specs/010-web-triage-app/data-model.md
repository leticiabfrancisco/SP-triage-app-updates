# Data Model: Web Triage App — Phase 1 Foundation

**Feature**: 010-web-triage-app | **Date**: 2026-07-16

## Entities

### SupportedLanguage

Represents a language the app can display in.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `code` | `string` | Yes | BCP 47 locale code (e.g., `'en'`, `'fr'`, `'ar'`) |
| `label` | `string` | Yes | Native display name (e.g., `'Français'`, `'العربية'`) |
| `dir` | `'ltr' \| 'rtl'` | Yes | Text direction for this language |

**Validation rules**:
- `code` must be unique across all entries.
- `label` must be non-empty.
- `dir` must be exactly `'ltr'` or `'rtl'`.

**Relationships**: Referenced by `LanguagePreference` and `TranslationBundle`.

---

### LanguagePreference

The shopper's resolved language, determined by a priority chain.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `code` | `string` | Yes | Resolved language code from the priority chain |
| `source` | `'storage' \| 'browser' \| 'fallback'` | Yes | How the language was determined |

**Resolution priority** (highest to lowest):
1. `'storage'` — Previously saved selection from localStorage
2. `'browser'` — First supported language from `Accept-Language` header
3. `'fallback'` — English (`'en'`), always available

**State transitions**:
- On first visit: `browser` or `fallback` → rendered
- On manual selection: any → `storage` (persisted to localStorage)
- On localStorage unavailable: `browser` or `fallback` → held in memory only

---

### TranslationBundle

A complete set of translated UI strings for one language.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `locale` | `string` | Yes | Language code this bundle covers |
| `strings` | `Record<TranslationKey, string>` | Yes | Key-value map of all UI strings |

**Validation rules**:
- Every `TranslationKey` must be present in the bundle (compile-time type check).
- English bundle is the source of truth — all keys in `en` must exist in every other bundle.

---

### TranslationKey (union type)

All UI string keys used across Phase 1 screens.

```typescript
type TranslationKey =
  | 'welcome.heading'
  | 'welcome.subtitle'
  | 'welcome.step1'
  | 'welcome.step2'
  | 'welcome.step3'
  | 'welcome.cta'
  | 'header.logo_alt'
  | 'language.select'
  | 'language.sheet_title'
  | 'error.invalid_link.title'
  | 'error.invalid_link.message'
  | 'error.invalid_link.guidance';
```

---

### CountryCode

A validated EU-27 country code extracted from the QR code URL.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `code` | `string` | Yes | 2-letter ISO 3166-1 alpha-2 code, lowercased |
| `valid` | `boolean` | Yes | Whether the code is in the EU-27 set |

**Validation rules**:
- Input is case-insensitive (normalized to lowercase).
- Must match one of the 27 EU member states: AT, BE, BG, HR, CY, CZ, DK, EE, FI, FR, DE, GR, HU, IE, IT, LV, LT, LU, MT, NL, PL, PT, RO, SK, SI, ES, SE.
- Missing or non-matching codes result in `valid: false`.

---

## State Management

### Language Store (Svelte writable)

```
┌─────────────┐     ┌──────────────────┐     ┌────────────────┐
│ localStorage │────▶│ Language Store    │────▶│ UI Re-render   │
│ (persisted)  │     │ (writable<string>)│     │ (all components)│
└─────────────┘     └──────────────────┘     └────────────────┘
       ▲                     │
       │                     │
       └─────────────────────┘
         subscribe → persist
```

- **Initialization**: Read localStorage → parse browser languages → fallback to `'en'`
- **Update**: On manual selection, store updates → subscribers re-render → localStorage persists
- **Direction**: Derived from store value → sets `<html dir>` and `<html lang>` attributes

---

## No Database / No Server State

Phase 1 is entirely client-side. All state lives in:
- URL parameters (`country_code`)
- Svelte stores (language preference)
- localStorage (persistence)
- Static TypeScript modules (translations, EU-27 list)
