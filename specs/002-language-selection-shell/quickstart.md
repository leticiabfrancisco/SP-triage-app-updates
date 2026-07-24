# Quickstart: Language Selection Shell

## Prerequisites

- **Node.js**: 20 LTS
- **pnpm**: 9+
- **Git branch**: `002-language-selection-shell`

## Setup

### 1. Install dependencies

```sh
pnpm install
```

### 2. Configure environment variables

Create `packages/frontend/.env.local` (already gitignored):

```env
JWT_SECRET=dev-only-secret-minimum-32-chars-long
```

> The secret must exactly match the value in `packages/api/.env.local` — tokens generated
> by the API must verify against the same secret in the frontend.

Create `packages/api/.env.local` (if not already present):

```env
JWT_SECRET=dev-only-secret-minimum-32-chars-long
API_KEY=dev-api-key
```

### 3. Start both services

In two terminals:

```sh
# Terminal 1 — API (token generation)
pnpm --filter api dev

# Terminal 2 — Frontend (language selection page)
pnpm --filter frontend dev
```

The frontend is available at `http://localhost:5173`.  
The API is available at `http://localhost:3000`.

## Generating Test Tokens

### Form-scan token

```sh
curl -s -X POST http://localhost:3000/api/qr/generate \
  -H "Content-Type: application/json" \
  -H "X-API-Key: dev-api-key" \
  -d '{"process": "form-scan", "form_id": "TF-000123", "expiry": "2027-01-01"}' \
  | grep -o '"t=[^"]*"'
```

### Kiosk-verification token

```sh
curl -s -X POST http://localhost:3000/api/qr/generate \
  -H "Content-Type: application/json" \
  -H "X-API-Key: dev-api-key" \
  -d '{
    "process": "kiosk-verification",
    "ref": "TF-000456",
    "airport": "LHR",
    "location": "Terminal 5",
    "kiosk_id": "K-007",
    "qr_instance_id": "550e8400-e29b-41d4-a716-446655440000",
    "expiry": "2027-01-01T14:30:00Z"
  }' | grep -o '"t=[^"]*"'
```

## Testing the Language Selection Page

### Happy path

```
http://localhost:5173/?t={token-from-above}
```

You should see the language selection page with 8 language buttons.

### Error states

```
# No token → redirects to /error
http://localhost:5173/

# Empty token → redirects to /error
http://localhost:5173/?t=

# Invalid token → redirects to /error
http://localhost:5173/?t=not-a-valid-jwt
```

### After language selection

Tapping a language button navigates to:

```
http://localhost:5173/en/form-scan?t={token}
```

The process placeholder page should render at this route.

## Running Tests

```sh
# All frontend tests (unit + integration)
pnpm --filter frontend test

# Watch mode during development
pnpm --filter frontend test:watch

# All tests across the monorepo
pnpm test
```

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| `/error` on valid token | JWT_SECRET mismatch between API and frontend | Ensure both `.env.local` files use identical secrets |
| 404 on `/en/form-scan` | Missing `[lang]/[process]/+page.svelte` | Ensure the placeholder page component exists |
| Token appears expired immediately | System clock skew or very short expiry in test | Use `"expiry": "2027-01-01"` in the generation request |
