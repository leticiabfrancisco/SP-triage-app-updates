# Spec: Tax Free Shopper — Language Selection Shell

## Overview

This iteration delivers the shared language selection entry point that every QR code scan flows through. When a shopper scans any Planet tax-free QR code, they land on this page. The page validates the JWT token in the URL, presents the shopper with a language choice, and routes them to the correct process page with their chosen language and token preserved in the URL.

This page is the single most important page in the system — it is the entry point for every shopper, every process, and every future iteration. It must be fast, accessible, clear, and handle all token error states gracefully.

## Goals

- Validate the JWT token from the URL query parameter on page load
- Display a language selection page that matches the visual reference (light grey background, white card, outlined language buttons, Planet logo)
- Route the shopper to the correct process page after language selection with token and language preserved in the URL
- Handle the root `/` route with no token by redirecting to the error page
- Handle invalid, expired, and tampered tokens by showing the error page
- All unit and integration tests pass

## Non-Goals

- No actual process pages (form scan, kiosk) — those are iterations 3–5
- No analytics events — that is iteration 6
- No second-scan security — that is a future iteration

---

## User Stories

### US-01: Token Validation on Landing

**As a** shopper who has scanned a QR code,
**I want** the page to immediately validate my token when I arrive,
**So that** I am either shown the language selection or redirected to the error page — never a broken or blank page.

**Acceptance Criteria:**
- The page reads the `t` query parameter from the URL on load
- If `t` is missing, the shopper is redirected to `/error`
- If `t` is present but invalid or tampered, the shopper is redirected to `/error`
- If `t` is present but expired, the shopper is redirected to `/error`
- If `t` is valid, the decoded payload is available to the page for routing purposes
- Token validation happens server-side (in SvelteKit's `+page.server.ts`) — not client-side only
- No technical error detail is exposed to the shopper

---

### US-02: Language Selection Page

**As a** shopper who has scanned a QR code,
**I want** to see a clean, simple page in my native context that asks me to select a language,
**So that** I can continue the process in my preferred language.

**Acceptance Criteria:**
- The page displays the Planet logo at the top
- A heading reads "Get your Tax Free form" (this is the default; it may vary by process in future iterations)
- A subheading reads "Quick and easy refunds for international shoppers"
- A card contains a globe icon, "Select your language" label, and a grid of language buttons
- The initial grid shows 8 languages: English, 简体中文, 繁體中文, 한국어, العربية, Português, Español, हिन्दी
- A "Show more languages" expandable section reveals additional languages (at least 2 placeholder entries)
- Each language is displayed in its own native script
- The page background is `#F5F5F5`, cards are `#FFFFFF`, buttons are outlined (white fill, black border, black text)
- The Planet logo (`·P` wordmark) appears at the bottom of the page
- The page is fully responsive and mobile-first
- The page is WCAG 2.1 AA compliant

---

### US-03: Language Selection and Routing

**As a** shopper who has selected a language,
**I want** to be taken to the correct process page in my chosen language,
**So that** the rest of the experience is in my language from this point forward.

**Acceptance Criteria:**
- Tapping a language button navigates to `/{lang}/{process}?t={jwt}`
- The language code used in the URL is the ISO 639-1 code (e.g. `en`, `zh-Hans`, `zh-Hant`, `ko`, `ar`, `pt`, `es`, `hi`)
- The `process` value is read from the decoded JWT payload
- The `t` token is preserved in the URL exactly as received
- Navigation happens immediately on button tap — no confirmation step
- If the process in the JWT is unrecognised, the shopper is redirected to `/error`

---

### US-04: Root Route Handling

**As a** shopper (or anyone) who navigates to the root URL `/` with no token,
**I want** to see the error page rather than a blank page or framework 404,
**So that** the experience is always controlled and on-brand.

**Acceptance Criteria:**
- A GET request to `/` with no `t` parameter redirects to `/error`
- A GET request to `/?t=` (empty token) redirects to `/error`
- The redirect is a server-side redirect (not a client-side JavaScript redirect)
- The error page shown is the same generic error page from Iteration 1

---

### US-05: Right-to-Left Language Support

**As a** shopper who selects Arabic,
**I want** the page layout to flip to right-to-left,
**So that** the text and layout feel natural in my language.

**Acceptance Criteria:**
- When Arabic is selected, the `dir="rtl"` attribute is set on the `<html>` element
- All other languages use `dir="ltr"`
- RTL layout is applied before the shopper reaches the process page (i.e. on the language page itself for the Arabic button label)
- The language selection card layout adapts correctly under RTL

---

## Constraints

- Builds on Iteration 1 — monorepo, design system, JWT service, error page, cookie banner, and GDPR footer are all in place
- Token validation must be server-side using the JWT service from Iteration 1
- Language codes must follow ISO 639-1 (with script subtags where needed: `zh-Hans`, `zh-Hant`)
- Routing must preserve the `t` parameter in the URL at all times
- The visual design must match the provided reference image (light grey background, white card, outlined buttons, Planet logo top and bottom)
- All existing Iteration 1 tests must continue to pass

---

## Language List

| Display Name | Native Script | ISO Code | Initial Grid |
|---|---|---|---|
| English | English | `en` | ✓ |
| Chinese Simplified | 简体中文 | `zh-Hans` | ✓ |
| Chinese Traditional | 繁體中文 | `zh-Hant` | ✓ |
| Korean | 한국어 | `ko` | ✓ |
| Arabic | العربية | `ar` | ✓ |
| Portuguese | Português | `pt` | ✓ |
| Spanish | Español | `es` | ✓ |
| Hindi | हिन्दी | `hi` | ✓ |
| French | Français | `fr` | Show more |
| Japanese | 日本語 | `ja` | Show more |

---

## Review & Acceptance Checklist

- [ ] Root `/` with no token redirects to `/error` (server-side)
- [ ] Root `/` with invalid token redirects to `/error`
- [ ] Root `/` with expired token redirects to `/error`
- [ ] Language selection page renders correctly on iOS Safari and Android Chrome
- [ ] All 8 initial language buttons visible in grid
- [ ] "Show more languages" expands to show French and Japanese
- [ ] Tapping English navigates to `/en/{process}?t={jwt}`
- [ ] Tapping Arabic navigates to `/ar/{process}?t={jwt}` and sets `dir="rtl"`
- [ ] Unrecognised process in JWT payload redirects to `/error`
- [ ] Page background is `#F5F5F5`, card is `#FFFFFF`, buttons are outlined
- [ ] Planet logo appears top and bottom
- [ ] WCAG 2.1 AA compliance verified
- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] Iteration 1 tests continue to pass
