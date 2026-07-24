# Plan: Tax Free Shopper — Project Foundation & Shared Infrastructure

## Tech Stack

| Layer | Choice | Version |
|---|---|---|
| Frontend framework | SvelteKit | Latest stable |
| Backend framework | Fastify | Latest stable |
| Language | TypeScript | 5.x |
| Token library | jsonwebtoken | Latest stable |
| Unit testing | Vitest | Latest stable |
| API integration testing | Supertest | Latest stable |
| Package manager | pnpm | Latest stable (workspaces for monorepo) |
| Node version | Node.js | 20 LTS |

---

## Monorepo Structure

```
tax-free-shopper/
├── packages/
│   ├── frontend/                  # SvelteKit app
│   │   ├── src/
│   │   │   ├── lib/
│   │   │   │   ├── design-system/ # Design tokens + base components
│   │   │   │   │   ├── tokens.css
│   │   │   │   │   ├── Button.svelte
│   │   │   │   │   ├── Card.svelte
│   │   │   │   │   └── README.md
│   │   │   │   ├── components/    # Shared app components
│   │   │   │   │   ├── CookieConsent.svelte
│   │   │   │   │   └── GdprFooter.svelte
│   │   │   │   └── jwt/
│   │   │   │       └── validate.ts # Client-side JWT decode (no verify)
│   │   │   ├── routes/
│   │   │   │   ├── +layout.svelte  # Root layout — consent banner + footer
│   │   │   │   ├── +layout.server.ts
│   │   │   │   └── error/
│   │   │   │       └── +page.svelte # Generic error page
│   │   │   └── app.css
│   │   ├── tests/
│   │   │   └── unit/
│   │   │       ├── jwt-validate.test.ts
│   │   │       ├── cookie-consent.test.ts
│   │   │       └── design-system.test.ts
│   │   ├── svelte.config.js
│   │   ├── vite.config.ts
│   │   └── package.json
│   │
│   └── api/                       # Node.js Fastify backend
│       ├── src/
│       │   ├── routes/
│       │   │   └── qr/
│       │   │       └── generate.ts  # POST /api/qr/generate
│       │   ├── middleware/
│       │   │   └── auth.ts          # Internal API key check
│       │   ├── services/
│       │   │   └── jwt.service.ts   # Sign + verify JWT logic
│       │   ├── schemas/
│       │   │   └── qr-generate.schema.ts  # Request/response validation
│       │   └── server.ts
│       ├── tests/
│       │   ├── unit/
│       │   │   └── jwt.service.test.ts
│       │   └── integration/
│       │       └── qr-generate.test.ts
│       └── package.json
│
├── pnpm-workspace.yaml
├── package.json
└── README.md
```

---

## Design System

### CSS Custom Properties (`tokens.css`)

```css
:root {
  /* Colour */
  --color-black: #000000;
  --color-white: #ffffff;
  --color-grey-100: #f5f5f5;
  --color-grey-200: #e5e5e5;
  --color-grey-400: #a3a3a3;
  --color-grey-700: #404040;
  --color-grey-900: #171717;

  /* Typography */
  --font-family-display: 'DM Sans', sans-serif;
  --font-family-body: 'DM Sans', sans-serif;
  --font-size-xs: 0.75rem;
  --font-size-sm: 0.875rem;
  --font-size-base: 1rem;
  --font-size-lg: 1.125rem;
  --font-size-xl: 1.25rem;
  --font-size-2xl: 1.5rem;
  --font-size-3xl: 1.875rem;

  /* Spacing */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;
  --space-16: 4rem;

  /* Border radius */
  --radius-sm: 0.25rem;
  --radius-md: 0.5rem;
  --radius-lg: 1rem;

  /* Transitions */
  --transition-fast: 150ms ease;
  --transition-base: 250ms ease;
}
```

### Base Components

**Button.svelte** — primary and secondary variants, full keyboard support, ARIA roles, focus-visible ring.

**Card.svelte** — container with consistent padding, border, and background using design tokens.

---

## JWT Service (`jwt.service.ts`)

### Sign
```typescript
interface QrPayload {
  process: string;
  exp: number;
  [key: string]: unknown; // process-specific fields
}

function signToken(payload: Omit<QrPayload, 'exp'>, expiry: string): string
// Uses HS256, signs with JWT_SECRET env var
// expiry is an ISO date string or duration
```

### Verify
```typescript
function verifyToken(token: string): QrPayload
// Throws TokenExpiredError | JsonWebTokenError on failure
// Returns decoded payload on success
```

---

## API: QR Code Generation

### `POST /api/qr/generate`

**Headers:**
```
x-api-key: {INTERNAL_API_KEY}
Content-Type: application/json
```

**Request body (Process 1 — form scan):**
```json
{
  "process": "form-scan",
  "form_id": "TF-000123",
  "expiry": "2025-11-01"
}
```

**Request body (Process 2 — kiosk):**
```json
{
  "process": "kiosk-verification",
  "airport": "LHR",
  "location": "Terminal 5",
  "kiosk_id": "K-007",
  "qr_instance_id": "550e8400-e29b-41d4-a716-446655440000",
  "expiry": "2025-03-15T14:30:45Z"
}
```

**Success response `200`:**
```json
{
  "url": "https://shopper.planet.com/?t=eyJhbGciOiJIUzI1NiJ9..."
}
```

**Error response `400`:**
```json
{
  "error": "Missing required field: process"
}
```

**Error response `401`:**
```json
{
  "error": "Unauthorized"
}
```

### Validation Rules
- `process` must be one of: `form-scan`, `kiosk-verification`
- `expiry` must be a valid future date
- For `form-scan`: `form_id` is required
- For `kiosk-verification`: `airport`, `location`, `kiosk_id`, `qr_instance_id` are all required

---

## Frontend Routes

### Root Layout (`+layout.svelte`)
- Renders `<CookieConsent />` on first visit (checks localStorage flag)
- Renders `<GdprFooter />` on all pages
- Imports `tokens.css` globally via `app.css`
- Sets `lang` attribute on `<html>` (defaults to `en` in this iteration)

### Error Page (`/error`)
- Displays a generic message: no link is no longer valid message
- Shows Planet logo
- No technical detail exposed
- Mobile-first, WCAG 2.1 AA
- Accessible heading structure

---

## Environment Variables

### API (`packages/api/.env`)
```
JWT_SECRET=<strong-random-secret>
INTERNAL_API_KEY=<strong-random-key>
SHOPPER_BASE_URL=https://shopper.planet.com
PORT=3000
```

### Frontend (`packages/frontend/.env`)
```
PUBLIC_API_BASE_URL=http://localhost:3000
```

---

## Test Plan

### Unit Tests (Vitest)

**`jwt.service.test.ts`**
- Signs a token and verifies the returned string is a valid JWT
- Verifies a valid token and returns the correct payload
- Throws on an expired token
- Throws on a tampered token signature
- Throws on a missing token

**`jwt-validate.test.ts` (frontend)**
- Decodes a valid JWT and returns payload fields
- Returns null for a malformed string
- Does not verify signature (verification is server-side only)

**`cookie-consent.test.ts`**
- Banner renders on first visit
- Accept stores consent flag and hides banner
- Decline hides banner without storing analytics consent
- Banner does not render if consent flag already set

**`design-system.test.ts`**
- Button renders with correct ARIA role
- Button fires onClick handler
- Card renders slot content correctly

### Integration Tests (Supertest)

**`qr-generate.test.ts`**
- `POST /api/qr/generate` with valid form-scan payload returns 200 and a URL containing a JWT
- `POST /api/qr/generate` with valid kiosk payload returns 200 and a URL
- `POST /api/qr/generate` with missing `process` returns 400
- `POST /api/qr/generate` with invalid `process` value returns 400
- `POST /api/qr/generate` with past expiry date returns 400
- `POST /api/qr/generate` without API key header returns 401
- `POST /api/qr/generate` with wrong API key returns 401
- The JWT in the returned URL decodes to contain the submitted process context fields

---

## Implementation Notes

- Use `pnpm workspaces` to manage the monorepo — a single `pnpm install` at root installs all packages
- Fastify is preferred over Express for its built-in TypeScript support and schema validation via `@fastify/type-provider-typebox`
- Google Fonts (`DM Sans`) loaded via `<link>` in `app.html` with `display=swap` for performance
- `JWT_SECRET` must be at least 32 characters — enforce this at server startup with a guard clause
- Cookie consent state stored in `localStorage` under key `planet_cookie_consent` — value is `"accepted"` or `"declined"`
- All Svelte components use `<script lang="ts">` for TypeScript
- Vitest config shared at monorepo root level where possible
