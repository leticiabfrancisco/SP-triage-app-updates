# Shopper Integrator

A monorepo providing small, QR-code-triggered web experiences for Tax Free Shoppers.

See [quickstart.md](specs/001-tax-free-shopper-platform/quickstart.md) for setup instructions.

## Packages

| Package | Description |
|---------|-------------|
| `packages/frontend` | SvelteKit mobile-first web app |
| `packages/api` | Fastify REST API — JWT signing, QR generation |

## Prerequisites

- Node.js 20 LTS
- pnpm ≥ 9

## Quick Start

```bash
pnpm install
cp packages/api/.env.example packages/api/.env
cp packages/frontend/.env.example packages/frontend/.env
# Edit both .env files with real secrets.
# JWT_SECRET and INTERNAL_API_KEY MUST be identical between packages/api/.env
# and packages/frontend/.env — they are shared secrets used to sign/verify
# tokens and authenticate server-to-server calls.

pnpm dev:up        # starts Postgres + Azurite (Docker), runs DB migrations, then starts the API on :3000
pnpm dev:frontend  # in a second terminal — http://localhost:5173
```

Stop the Docker services when done:

```bash
pnpm dev:down
```

## Testing

```bash
pnpm test   # all packages
pnpm lint   # all packages
```
