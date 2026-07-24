# Web Triage App — Plan

> Extracted from Copilot session `bd8187bc` (2026-07-16)

## TL;DR

New `packages/triage-web` SvelteKit package deployed to Vercel. Guides shoppers from static QR code → language selection → country of purchase → trip details → decision routing → location-specific customs instructions. No backend API — all content from Keystatic CMS, geolocation from Vercel Edge + browser, analytics via PostHog.

---

## Architecture Decisions

- **Separate package** (`packages/triage-web`) — clean slate, adapter-vercel, no kiosk/JWT baggage
- **No Fastify API** — all data is CMS content, edge geolocation, and client state
- **Keystatic Cloud** — content committed to GitHub, admin via email/password (1-2 users)
- **No URL language prefix** — stored in localStorage, auto-detected from browser
- **State** — Svelte stores + localStorage for departure country preference
- **Styling** — Plain CSS + Svelte scoped styles, referencing Solar DS React patterns
- **Geolocation cascade** — Vercel edge IP → browser Geolocation API → country of purchase (EU-27 only)
- **Digital countries** — static constant (movable to CMS later)
- **Scanbot** — not used in this flow, old code preserved in existing package

---

## Flow

```
Static QR: /form-scan/{country_code}
    ↓
Start/Context Screen — welcome, auto-detected language, "Select Language" → bottom sheet
    ↓
Country of Purchase — dropdown pre-filled from QR country code
    ↓
Trip Details — departure country (smart defaults) → departure location (cascading, CMS) → departure date
    ↓
Decision Logic (computed):
  IF departure ≠ issuing OR issuing NOT digital → "Send form to Planet" instructions
  ELSE → "Digital customs" instructions
    ↓
Instructions — Step 1: Customs approval (per-location) + Step 2: Path-specific (Lottie + photos + text)
```

---

## Decision Logic

- If `departure_country != issuing_country` → Form needs to be sent to Planet (YES)
- If `issuing_country` is non-digital (not in a list of countries with digital customs integrations) → Form needs to be sent to Planet (YES)
- Otherwise (`departure_country == issuing_country` AND `issuing_country` is digital) → No need to send form (NO)

---

## Geolocation Cascade (for departure country default)

1. Check session (any previously selected country in localStorage)
2. Server-side IP geolocation via Vercel edge (if in EU, use it)
3. Browser Geolocation API (if step 2 didn't work)
4. Fall back to country of purchase

---

## Vertical Slices

### Phase 1: Foundation

| Slice | Summary | Depends on |
|-------|---------|------------|
| **1 — Project Scaffold & Vercel Deploy** | Create `packages/triage-web`, SvelteKit + adapter-vercel, Vercel project, basic `/form-scan/[country]` route | — |
| **2 — i18n Foundation** | Translation JSON files (7-8 langs), browser detection via `accept-language-parser`, reactive Svelte store backed by localStorage, English fallback | Slice 1 |

### Phase 2: Core Flow Screens

| Slice | Summary | Depends on |
|-------|---------|------------|
| **3 — Start Screen + Language Selection** | Welcome layout, Planet branding, bottom sheet language overlay, pre-select from browser | Slice 2 |
| **4 — Country of Purchase** | Extract `[country]` param, EU-27 dropdown pre-filled, "Continue" navigation | Slice 3 |
| **5 — Trip Details** | Departure country (smart defaults), cascading location dropdown (hardcoded initially), date picker | Slice 4 |
| **6 — Decision Logic + Instructions Page** | Static digital-countries list, routing function, instructions layout with text/image/Lottie blocks (placeholder content) | Slice 5 |

### Phase 3: Infrastructure Integrations (parallel with each other after Phase 2)

| Slice | Summary | Depends on |
|-------|---------|------------|
| **7 — Vercel Edge Middleware & Geolocation** | `hooks.server.ts` reads `x-vercel-ip-country`, browser Geolocation wrapper, wire into Trip Details defaults | Slice 5 |
| **8 — Keystatic CMS** | Install + configure collections (locations, instructions), Cloud admin, wire into Trip Details + Instructions page | Slice 6 |
| **9 — PostHog Analytics** | Client + server SDK, detailed events per step, drop-off tracking | Slice 6 |

### Phase 4: Content & Polish

| Slice | Summary | Depends on |
|-------|---------|------------|
| **10 — Content Population & Lottie** | Lottie player library, upload animations/photos, populate CMS for priority locations | Slice 8 |

---

## Verification

1. `pnpm --filter triage-web build` passes
2. Vercel preview deploy resolves `/form-scan/es` → completes full flow
3. Language: auto-detects, changes persist, all screens re-render
4. Decision logic: ES→ES digital = NO path; ES→FR = YES path; non-digital issuing = YES path
5. PostHog dashboard shows funnel events
6. Keystatic admin edits reflect on frontend
7. localStorage: departure country preference remembered across visits

---

## Excluded

- Scanbot scanning (future iteration — not removed, just not accessible)
- A/B testing (deferred)
- JWT token-based entry / existing kiosk flow modifications
- User accounts or authentication

---

## Context from Discussion

**Key clarifications from the session:**

- The triage flow replaces the existing form-scan flow but keeps old code around
- The kiosk flow remains unchanged
- Entry point is a static QR code: `/form-scan/{country_code}` (e.g. `/form-scan/es`)
- Scanbot is NOT part of this flow — doesn't need a feature flag, just not accessible
- "Purchase Details" screen is just "Select country of purchase" (single dropdown, pre-filled from QR)
- Departure locations come from Keystatic CMS (cascading dropdown dependent on selected country)
- Instructions are CMS-managed, per-location, with text + photos + Lottie animations
- Both YES and NO paths start with customs approval journey, then diverge
- 7-8 languages supported, no URL prefix, browser auto-detect with localStorage persistence
- Digital countries list is a static constant initially (can move to CMS later)
