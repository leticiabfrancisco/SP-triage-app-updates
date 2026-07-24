# Quickstart: Form Scan

## Prerequisites

- **Node.js**: 20 LTS
- **pnpm**: 9+
- **PostgreSQL**: 14+ running locally (or Docker)
- **Azurite**: Azure Blob Storage emulator (installed below)
- **Git branch**: `003-form-scan`

---

## Setup

### 1. Install dependencies

```sh
pnpm install
```

> `pnpm install` runs the `postinstall` script in `packages/frontend` which copies the Scanbot
> WASM engine files to `packages/frontend/static/wasm/`. If `static/wasm/` is empty after
> install, run `pnpm --filter frontend postinstall` manually.

### 2. Configure environment variables

**`packages/api/.env.local`**

```env
# JWT
JWT_SECRET=dev-only-secret-minimum-32-chars-long

# API key
API_KEY=dev-api-key

# Azure Blob Storage — Azurite local emulator
AZURE_STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true
AZURE_BLOB_CONTAINER=dev

# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/taxfree_dev
```

**`packages/frontend/.env.local`**

```env
# JWT
JWT_SECRET=dev-only-secret-minimum-32-chars-long

# Scanbot (empty = trial / watermark mode — acceptable for development)
PUBLIC_SCANBOT_LICENSE_KEY=

# Planet shopper portal URL
PUBLIC_PORTAL_URL=https://portal.planet.com
```

### 3. Start Azurite (Azure Blob Storage emulator)

In a dedicated terminal:

```sh
pnpm --filter api azurite
```

This starts Azurite on the default ports (Blob: 10000, Queue: 10001, Table: 10002).

> **First run**: Azurite creates its data files in `packages/api/.azurite/`. This directory is
> gitignored. You can delete it to reset Azurite state.

### 4. Create the Azurite blob container

```sh
# Using Azure CLI with Azurite endpoint
az storage container create \
  --name dev \
  --connection-string "UseDevelopmentStorage=true"

# Or using the Azure Storage Explorer (connect to Azurite at http://127.0.0.1:10000)
```

### 5. Set up the database

Start a PostgreSQL instance if not running:

```sh
# Docker option
docker run -d --name taxfree-pg \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=taxfree_dev \
  -p 5432:5432 postgres:16
```

Run migrations:

```sh
pnpm --filter api db:migrate
```

This executes `packages/api/src/db/migrations/001_create_scans_table.sql` and creates the
`schema_migrations` tracking table.

### 6. Start both services

```sh
# Terminal 1 — API
pnpm --filter api dev

# Terminal 2 — Frontend
pnpm --filter frontend dev
```

Frontend: `http://localhost:5173`  
API: `http://localhost:3000`

---

## Testing the Form Scan Flow

### Generate a form-scan token

```sh
curl -s -X POST http://localhost:3000/api/qr/generate \
  -H "Content-Type: application/json" \
  -H "X-API-Key: dev-api-key" \
  -d '{"process": "form-scan", "ref": "TF-000123", "expiry": "2027-01-01"}'
```

The response includes a QR code URL. Copy the `t=...` query parameter value.

### Open the language selection page

```
http://localhost:5173/?t={token}
```

Select a language. You will be navigated to `/{lang}/form-scan?t={token}`.

### On the process page

The RTU UI launches automatically once the engine is ready and the license is checked. In
development (empty `PUBLIC_SCANBOT_LICENSE_KEY`), Scanbot runs in trial mode with a watermark —
the scanner launches for 60 seconds before expiring.

The `static/wasm/` directory must be populated (by `postinstall`) for the engine to load. If the
scanner shows an engine error, run `pnpm install` again from the repo root.

---

## Testing the Upload API Directly

### Successful upload

```sh
# Encode a test image as base64
BASE64_IMAGE=$(base64 -i test-form.jpg)

curl -X POST http://localhost:3000/api/scan/upload \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d "{\"image\": \"$BASE64_IMAGE\", \"ref\": \"TF-000123\", \"process\": \"form-scan\"}"
```

Expected response:
```json
{
  "blob_url": "http://127.0.0.1:10000/devstoreaccount1/dev/TF-000123_1716825600.jpg",
  "scan_id": "a1b2c3d4-..."
}
```

### Record a failure

```sh
curl -X POST http://localhost:3000/api/scan/failure \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '{"ref": "TF-000123", "process": "form-scan", "failure_reason": "blur"}'
```

---

## Running Tests

```sh
# All tests (unit + integration)
pnpm test

# Frontend tests only
pnpm --filter frontend test

# API tests only
pnpm --filter api test

# Watch mode (frontend)
pnpm --filter frontend test --watch
```

### Integration test database setup

Integration tests use a separate `taxfree_test` database. Set `DATABASE_URL` in
`packages/api/.env.test`:

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/taxfree_test
AZURE_STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true
AZURE_BLOB_CONTAINER=test
```

The test suite's `beforeAll` hook creates the `test` Azurite container and runs migrations
automatically.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Camera doesn't open | Ensure the page is served over HTTPS or `localhost` — camera APIs require a secure context |
| Azurite connection refused | Start Azurite first: `pnpm --filter api azurite` |
| `ECONNREFUSED` on database | Check PostgreSQL is running and `DATABASE_URL` is correct |
| Scanbot init fails | Check browser console — network error loading Scanbot engine from CDN; check connectivity |
| Token expired | Generate a new token with a future expiry |
| 403 ref mismatch | Ensure the `ref` in the request body matches the `ref` claim in the JWT |

---

## Azure Blob Lifecycle Management (90-day retention)

> **Local development**: Azurite does **not** emulate lifecycle policies. Blobs in `.azurite/`
> persist indefinitely. Delete the `.azurite/` directory to reset local blob state.

### Production — create the lifecycle policy

Apply this Azure CLI command to set a 90-day delete policy on the `prod` container:

```sh
az storage account management-policy create \
  --account-name <STORAGE_ACCOUNT_NAME> \
  --resource-group <RESOURCE_GROUP> \
  --policy '{
    "rules": [
      {
        "name": "delete-blobs-after-90-days",
        "enabled": true,
        "type": "Lifecycle",
        "definition": {
          "filters": { "blobTypes": ["blockBlob"], "prefixMatch": [] },
          "actions": {
            "baseBlob": { "delete": { "daysAfterModificationGreaterThan": 90 } }
          }
        }
      }
    ]
  }'
```

Apply equivalent rules to the `dev` and `test` containers by adjusting `prefixMatch` or creating
separate policies per container as required by your storage account configuration.
