# Quickstart: Project Foundation & Shared Infrastructure

**Branch**: `001-tax-free-shopper-platform`  
**Date**: 2026-05-13

## Prerequisites

- Node.js 20 LTS
- pnpm (latest stable) — install via `npm install -g pnpm`

## Initial Setup

```bash
# Clone the repository
git clone <repo-url>
cd tax-free-shopper

# Install all workspace dependencies (frontend + api)
pnpm install
```

## Environment Variables

```bash
# API
cp packages/api/.env.example packages/api/.env
# Edit packages/api/.env — set JWT_SECRET (min 32 chars) and INTERNAL_API_KEY

# Frontend
cp packages/frontend/.env.example packages/frontend/.env
# Edit if API runs on a non-default port
```

## Run in Development

```bash
# Start API (port 3000)
pnpm --filter api dev

# Start frontend (port 5173) — in a separate terminal
pnpm --filter frontend dev
```

Open `http://localhost:5173` — you should see the root layout with the GDPR footer.
Navigate to `/error` to see the generic error page.

## Run Tests

```bash
# All tests (unit + integration) across both packages
pnpm test

# Tests for a single package
pnpm --filter api test
pnpm --filter frontend test

# Watch mode (unit tests)
pnpm --filter api test:watch
```

## Generate a QR Code URL (manual smoke test)

```bash
curl -X POST http://localhost:3000/api/qr/generate \
  -H "Content-Type: application/json" \
  -H "x-api-key: <your-INTERNAL_API_KEY>" \
  -d '{"process":"form-scan","form_id":"TF-000001","expiry":"2027-01-01"}'
```

Expected response:
```json
{ "url": "http://localhost:5173/?t=eyJhbGci..." }
```

Open the returned URL in a browser. Because no process page exists yet, you will land on the
generic error page — this is the expected behaviour in iteration 1.

## Validate the API Contract

The OpenAPI contract is at `specs/001-tax-free-shopper-platform/contracts/qr-generate.json`.
Any OpenAPI-compatible tool (Insomnia, Postman, Stoplight) can import it directly.
