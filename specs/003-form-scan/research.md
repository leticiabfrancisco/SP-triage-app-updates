# Research: Form Scan

**Feature**: 003-form-scan  
**Phase**: 0 — Pre-design unknowns resolved  
**Date**: 2026-05-17 (updated from 2026-05-15 — architecture revised to RTU UI)

---

## 1. Scanbot Web SDK — RTU UI vs. DOM-Container API

**Decision**: Use the Scanbot Web SDK **Ready-to-Use (RTU) UI** (`scanbot-web-sdk/ui`). Call
`ScanbotSDK.UI.createDocumentScanner(config)` with a `DocumentScanningFlow` config object.
Do not use the lower-level `scanbot-web-sdk` DOM-container API.

**Rationale**: The DOM-container API (`sdk.createDocumentScanner({ containerId, … })`) requires
the host page to manage a DOM element with explicit height, call `tick()` before SDK init, wire
quality callbacks manually, and dispose the scanner on unmount. This adds ~200 lines of boilerplate
to `FormScanner.svelte` — a constitution violation requiring a `ScannerOverlay.svelte` decomposition.

The RTU UI renders its own full-screen overlay via `createDocumentScanner(config)` — an async call
that blocks until scanning is complete or cancelled. No DOM container is needed. No `onDestroy`
cleanup. No quality hook wiring. The `FormScanner.svelte` component becomes a pure lifecycle
orchestrator with no HTML template, well within the 150-line file-size limit.

RTU UI configuration covers all requirements:
- `config.outputSettings.pagesScanLimit = 1` — single capture, no review screen
- `config.screens.camera.viewFinder.aspectRatio` — A4 proportioned viewfinder
- `config.palette.*` — Planet brand colours
- `config.localization.*` — per-language guidance strings
- `config.screens.camera.introduction.showAutomatically = false` — auto-launch (no intro screen)

**SDK singleton pattern**: `getSdk()` initialises once and returns the same instance thereafter.
`checkLicense()` is called before each scanner launch — the SDK has no internal expiry check.

**SSR guard**: `import('scanbot-web-sdk/ui')` is a dynamic import inside `onMount` — never at
module top level — preventing the SSR bundler from including browser-only WASM code in the server
render.

**Alternatives considered**:
- DOM-container API (previous approach) — Rejected: requires DOM management (`tick()`, container
  height), quality-callback wiring, and `onDestroy` disposal; too many responsibilities for one
  component; requires `ScannerOverlay.svelte` decomposition.
- MediaDevices API + custom document detection — Rejected: requires building a real-time
  edge-detection pipeline; significant complexity with no quality guarantee.

---

## 2. Scanbot WASM — Self-Hosted via vite-plugin-static-copy

**Decision**: Use the `document-scanner` flavor of the Scanbot WASM engine, copied to
`packages/frontend/static/wasm/` at build time via `vite-plugin-static-copy`. Set
`enginePath: '/wasm/'` in `ScanbotSDK.initialize()`.

**Rationale**: CDN delivery (`jsdelivr.net`) was used in the prototype and is **not acceptable
in production**: CORS failures occur on some airport Wi-Fi networks, CDN version drift can break
the scanner silently, and WASM delivery from a third-party origin fails under strict CSP policies.
Self-hosting ensures the engine loads from the same origin as the app.

`document-scanner` flavor (not `complete`) covers document scanning and image filters. It is
significantly smaller than `complete` — TIFF generation and MRZ scanning are not needed in this
iteration.

`vite-plugin-static-copy` copies from `node_modules/scanbot-web-sdk/bundle/bin/document-scanner/*`
to `static/wasm/` at build time. A `postinstall` script in `packages/frontend/package.json`
ensures the files are in place after `pnpm install` (required for dev server; Vite plugin covers
production builds).

**Alternatives considered**:
- CDN delivery (previous approach) — Rejected: CORS failures in airport environments; version
  drift risk; fails under strict CSP.
- Manual `cp` only (no plugin) — Rejected: breaks production builds where `pnpm install` doesn't
  run in the same step as `vite build`.

---

## 3. Azure Blob Storage — Private Access and Connection String

**Decision**: Blobs are stored with **private container access** (no public blob access). The
`blob_url` stored in `scans.blob_url` is an internal Azure URL — not usable by unauthenticated
callers. Ops access to individual blobs uses SAS tokens generated on demand. Use
`BlobServiceClient.fromConnectionString()` with `AZURE_STORAGE_CONNECTION_STRING` for all
environments including production.

**Rationale**: Form images contain personal tax data (PII). Private blob access is a legal and
operational requirement — direct URL access without a valid signed token must return an
authorisation error (FR-023, SC-009). The `blob_url` in the database serves as an internal
reference for ops; it is never returned to the frontend in a usable form.

`fromConnectionString` is safe for server-side use (never reaches the browser). The connection
string is stored in Azure Key Vault and injected at deploy time. Managed identity
(`DefaultAzureCredential`) is the long-term goal but requires RBAC role assignment — deferred to
a future infrastructure iteration.

**Blob naming**: `{ref}_{unix_timestamp}.jpg` — e.g. `TF-000123_1716825600.jpg`. The `ref` comes
from the verified JWT payload, preventing a client from crafting a blob name to overwrite another
shopper's image.

**Container selection**: `AZURE_BLOB_CONTAINER` env var (`dev` | `test` | `prod`). Never derived
from request data. Azurite supports private containers locally via the same connection string.

**Alternatives considered**:
- Public blob access — Rejected: images contain PII; direct URL access would expose personal data
  without authentication.
- SAS token URLs as the stored reference — Rejected: SAS tokens expire, making stored URLs stale
  and useless for ops retrieval.

---

## 4. PostgreSQL — Duplicate Scan Check in Page Server Load

**Decision**: In `+page.server.ts`, after JWT validation, query the `scans` table for an existing
`outcome = 'success'` record for the form `ref`. Return `alreadyScanned: true` if one exists.
The page renders `ScanAlreadyScanned` if true — the scanner never initialises.

**Rationale**: The duplicate check must be server-side (not client-side) to prevent a shopper from
bypassing it by disabling JavaScript or intercepting the page data. Running it in the SvelteKit
load function ensures the block is applied before the page HTML is rendered. The `idx_scans_ref`
index on the `ref` column makes this a sub-millisecond lookup. `LIMIT 1` ensures early exit.

The check uses a `SELECT … LIMIT 1` — no `COUNT(*)`, no join. If `rows.length > 0`, the
reference has a prior success. No redirect is used — the conditional render in `+page.svelte`
handles the blocker state without a round-trip.

**Alternatives considered**:
- Client-side check after page load — Rejected: can be bypassed; inconsistent timing.
- Redirect to a separate "already scanned" route — Rejected: unnecessary round-trip; adds a new
  route to the routing tree; the conditional render in `+page.svelte` is sufficient.

---

## 5. Back Navigation After Success — history.replaceState

**Decision**: When `state` transitions to `'success'` in `+page.svelte`, call
`history.replaceState(null, '', window.location.href)` to replace the current history entry.

**Rationale**: Without this call, the browser back button from the success confirmation returns
the shopper to the scan-ready state (where `state === 'scanning'`). This is confusing and
potentially allows a second scan attempt on a form that has already been processed.
`history.replaceState` replaces the current entry without adding a new one — pressing back from
success returns the shopper to the page they were on before the scan (e.g. language selection).
The `ScanAlreadyScanned` component additionally catches the edge case where the shopper navigates
back and forward again after a successful scan (the server-side check will block the scanner
on the return visit).

**Alternatives considered**:
- `goto('/', { replaceState: true })` — Rejected: navigates away from the success page
  immediately rather than showing confirmation first.
- `history.pushState` — Rejected: adds a history entry rather than replacing; pressing back still
  returns to the scan-ready state.

---

## 6. Engine Error — Separated from Scanner Errors

**Decision**: Separate the `getSdk()` call into its own try/catch block in `FormScanner.svelte`'s
`onMount`. If `getSdk()` throws, dispatch `{ type: 'engine-error', recoverable: false }` and
return immediately — do not attempt to call scanner APIs.

**Rationale**: Engine load failure (WASM files unavailable, CORS block, or browser rejection) is
architecturally distinct from scanner errors (permission denied, unsupported browser, license
expired). Engine failure is non-recoverable in the current session — there is no meaningful "Try
again" action. Keeping it separate ensures the correct error type and `recoverable: false` flag
reach `ScanError.svelte` without ambiguity. A single catch block for both `getSdk()` and scanner
errors would have to infer the failure source from error message text — fragile and tested poorly.

**Alternatives considered**:
- Single try/catch for init + scanner — Rejected: requires error-message string matching to
  distinguish engine failure from scanner errors; brittle against SDK version changes.

---

## 7. ref Validation — 401 not 403 for Mismatch

**Decision**: When the `ref` in the request body does not match the `ref` in the verified JWT
payload, return `401 Unauthorized` (not `403 Forbidden`).

**Rationale**: The spec (FR-028 and the API contract) specifies `401` for all authorisation
failures on this endpoint, treating ref mismatch as an authentication boundary violation — the
client does not have authority to act on behalf of a different ref. The existing code incorrectly
returns `403`; this is corrected in the upload route.

**Alternatives considered**:
- 403 Forbidden (previous approach) — Rejected: spec requires 401 for all auth failures on this
  endpoint for consistency.

---

## 8. Fastify Body Handling — Base64 JSON

**Decision**: Accept the image as a base64-encoded string in a JSON request body
(`Content-Type: application/json`). Fastify's built-in `bodyLimit` is configured at 8 MB
(covers a 5 MB decoded image encoded to ~6.7 MB base64 with JSON overhead). No
`@fastify/multipart` plugin is needed.

**Rationale**: A JSON body allows the same `Authorization` header middleware and JSON schema
validation to apply without additional plugin wiring. The 5 MB image cap is enforced by Fastify's
`bodyLimit` — any request over 8 MB is rejected with `413` before the route handler runs.

**Alternatives considered**:
- `@fastify/multipart` — Rejected: adds a plugin dependency and requires separate streaming logic;
  base64-in-JSON is simpler and sufficient for the image sizes expected.

---

## 9. PostgreSQL Migration Runner

**Decision**: Minimal custom runner: `db/migrate.ts` reads `.sql` files from
`src/db/migrations/` in alphanumeric order, executes each in a transaction, and tracks applied
files in a `schema_migrations` table.

**Rationale**: A full ORM (Prisma, TypeORM, Drizzle) adds dependency surface, a code-generation
step, and a conceptual layer that conflicts with the Simplicity principle. One SQL migration file
does not justify an ORM. Run via `pnpm db:migrate`.

**Alternatives considered**:
- Prisma — Rejected: code generation and schema DSL are unnecessary for a single table.
- Drizzle ORM — Rejected: still requires a schema definition file and migration generation; YAGNI.

---

## 10. File Size — localization.ts and FormScanner.svelte Monitoring

**Decision**: Both `localization.ts` (~125 lines) and `FormScanner.svelte` (~125 lines) are
within the 150-line limit. No decomposition is required at this time. Both are flagged for
monitoring.

**Rationale**: `localization.ts` contains 10 language blocks × 8 strings = 80 entries plus type
annotations and the `applyScannerLocalization` function. `FormScanner.svelte` is a lifecycle
orchestrator with no HTML template. Both are borderline and must not grow further without
decomposition.

If `localization.ts` approaches 150 lines (e.g., when more string keys are added per language),
split by language family: `localization.ltr.ts` (Latin-script) and `localization.rtl.ts`
(Arabic) plus separate files for CJK scripts, re-exported from `localization.ts`.

**Alternatives considered**:
- Pre-emptive decomposition now — Rejected: files are within limit; premature decomposition
  adds indirection without current benefit (YAGNI).

---

## Post-Phase-1 Constitution Re-check

All five gates remain satisfied after design:

| Gate | Status | Note |
|------|--------|------|
| I. SOLID Design | ✅ | Each file has one responsibility; RTU UI removes need for ScannerOverlay decomposition |
| II. Test-First | ✅ | All test cases listed in tasks before production code tasks |
| III. Simplicity | ✅ | RTU UI, plain fetch(), single SELECT for duplicate check, history.replaceState |
| IV. File Size | ✅ | All planned files < 150 lines; localization.ts and FormScanner.svelte monitored |
| V. Deliberate Design | ✅ | All architecture decisions documented above before tasks are written |

---

## 1. Scanbot Web SDK — Initialisation and Quality Hooks

**Decision**: Use `ScanbotSDK.initialize()` as a browser-only singleton in `scanner.ts`.
Call `ScanbotSDK.UI.createDocumentScanner()` with a `DocumentScanningFlow` config object.
Map Scanbot's built-in quality callbacks to `MessageKey` values for guidance messages.

**Rationale**: The Scanbot Web SDK ships a ready-made document-scanning UI (`createDocumentScanner`)
with configurable quality thresholds (`acceptedAngleScore`, `acceptedSizeScore`). This UI renders
its own guidance overlay, eliminating the need to build a camera pipeline from scratch. The SDK
must be initialised in the browser only — wrapping `initScanbot()` in SvelteKit's `onMount` and
guarding with `if (browser)` from `$app/environment` is the correct pattern.

The singleton pattern (`if (sdkInstance) return sdkInstance`) prevents double-initialisation on
re-renders and component unmount/remount cycles.

**Scanbot container constraint**: The SDK requires a DOM element with an explicit height before
`createDocumentScanner()` is called. The component must render the container `<div>` first,
then call `tick()` (from `svelte`) to flush the DOM before invoking the SDK.

**Quality priority order** (mapped to `MessageKey`):
| Priority | Condition | MessageKey |
|----------|-----------|------------|
| 1 (highest) | Low light | `guidance.too_dark` |
| 2 | Blur / camera shake | `guidance.blur` |
| 3 | Too close / too far | `guidance.too_close` / `guidance.too_far` |
| 4 (lowest) | Skew | `guidance.skew` |

**License key**: An empty string in `PUBLIC_SCANBOT_LICENSE_KEY` activates trial/watermark mode —
the SDK does not throw. This is acceptable for development.

**Alternatives considered**:
- MediaDevices API + custom document detection — Rejected: significant engineering complexity for
  real-time edge detection; no quality metrics without a computer-vision library.
- `getUserMedia` + `<canvas>` capture — Rejected: requires full quality-analysis pipeline; violates
  Simplicity principle when a purpose-built SDK is available.

---

## 2. Azure Blob Storage — Connection String vs. Managed Identity

**Decision**: Use `BlobServiceClient.fromConnectionString()` with `AZURE_STORAGE_CONNECTION_STRING`
for all environments including production. Use Azurite locally.

**Rationale**: The team operates a single-tenant managed Azure environment where connection strings
are stored in Azure Key Vault and injected as environment variables at deploy time. Managed identity
(`DefaultAzureCredential`) is the long-term goal but requires RBAC role assignment on the storage
account — an infra prerequisite outside the scope of this iteration.

`fromConnectionString` is safe for server-side use: the connection string never reaches the browser.
The API processes images server-side after receiving a base64 payload over HTTPS from an
authenticated frontend.

**Blob naming convention**: `{ref}_{unix_timestamp}.jpg` — e.g. `TF-000123_1716825600.jpg`.
The `ref` comes from the verified JWT payload (not from the request body directly), preventing
a client from naming blobs to overwrite others.

**Container selection**: `AZURE_BLOB_CONTAINER` env var (`dev` | `test` | `prod`). Never derived
from request data. Container names are created by infra before deployment.

**Private access**: Blobs are private — no public URL works. The stored `blob_url` in the
database is the internal Azure URL, usable only by authenticated backend requests. The frontend
does not receive a usable download URL; it only receives confirmation of success.

**Alternatives considered**:
- `DefaultAzureCredential` (managed identity) — Deferred: requires RBAC setup in Azure; not
  available in the current infra provision.
- SAS token URLs — Rejected for audit records: SAS tokens expire, making stored URLs stale.
  The URL in the DB is for internal reference only, not display.

---

## 3. PostgreSQL Migration Runner — node-postgres Without ORM

**Decision**: Use a minimal custom migration runner: a `db/migrate.ts` script that reads `.sql`
files from `src/db/migrations/` in alphanumeric order and executes each in a transaction using
`pg` (node-postgres). Migrations track applied files in a `schema_migrations` table.

**Rationale**: A full ORM (Prisma, TypeORM, Drizzle) adds significant dependency surface, a code
generation step, and a conceptual layer that conflicts with the project's "simplest solution that
satisfies the requirement" principle. The `scans` table migration is a single SQL file. A
`schema_migrations` table is the only bookkeeping needed:

```sql
CREATE TABLE IF NOT EXISTS schema_migrations (
  filename TEXT PRIMARY KEY,
  applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

The `pnpm db:migrate` script runs this at startup.

**Alternatives considered**:
- Prisma — Rejected: code generation step, `prisma.schema` DSL, migration diff tooling; overkill
  for one table.
- Drizzle ORM — Rejected: still requires schema definition file and migration generation; YAGNI.
- Flyway / Liquibase — Rejected: JVM dependency; incompatible with the Node.js runtime.

---

## 4. Fastify Body Handling — Base64 JSON vs. Multipart

**Decision**: Accept the image as a base64-encoded string in a JSON request body (not
`multipart/form-data`). Use Fastify's built-in body size limit (`bodyLimit`) rather than
`@fastify/multipart`.

**Rationale**: Sending the image as `{ "image": "<base64>" }` over `application/json` allows
the same auth middleware (JWT `Authorization` header check) and the same JSON schema validation
(`@fastify/type-provider-typebox` / Typebox schema) to apply without additional plugin wiring.

A 5 MB image encoded as base64 is ~6.7 MB of JSON — within the adjusted `bodyLimit` of 8 MB
configured on the route. This is simpler than `multipart/form-data` parsing, which would require
`@fastify/multipart` and separate streaming logic.

The iteration plan referenced `@fastify/multipart` as a possibility; after evaluation, base64-
in-JSON is simpler and avoids a new plugin dependency.

**Alternatives considered**:
- `@fastify/multipart` with streaming upload — Rejected: requires a different auth extraction path
  (headers available before body), adds plugin, complicates integration tests.
- Raw binary body — Rejected: Fastify's default body parser does not handle `application/octet-
  stream`; would require a custom content-type parser.

---

## 5. Azurite — Local Azure Storage Emulator

**Decision**: Use Azurite v3 (npm package) for local development. Configure via
`AZURE_STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true` in `packages/api/.env.development`.
Run Azurite via `pnpm azurite` script (added to `packages/api/package.json`).

**Rationale**: Azurite v3 emulates Blob, Queue, and Table storage. The `UseDevelopmentStorage=true`
connection string is the Azurite default and is recognised by the Azure SDK automatically.
No Azure subscription is needed for local development or CI integration tests.

For CI (GitHub Actions), run Azurite as a service container or via `npx azurite --silent` in the
test setup. Blob container names (`dev`, `test`, `prod`) must be created before tests run —
add a `beforeAll` fixture in `blob.service.test.ts` that calls `createContainerIfNotExists()`.

**Alternatives considered**:
- Real Azure Blob Storage (dev account) — Rejected: requires Azure credentials in CI; costs money;
  blobs accumulate in shared storage making tests brittle.
- Mock the Azure SDK — Considered as a complement: unit tests mock the SDK; integration tests use
  Azurite for end-to-end blob interaction.

---

## 6. Image Upload Flow — ref Validation

**Decision**: Extract `ref` from the verified JWT payload inside the route handler and use that
for blob naming and the audit record. The `ref` in the request body is cross-validated against
the JWT `ref` claim — mismatch → 403.

**Rationale**: This prevents a client with a valid token for ref `TF-000001` from uploading an
image and naming it as ref `TF-999999`. The JWT is the authoritative source of ref. The request
body `ref` is accepted as a convenience for logging / early validation but is superseded by the
JWT value.

**Alternatives considered**:
- Trust request body `ref` alone — Rejected: allows any authenticated shopper to overwrite another
  shopper's blob by sending a different ref.
- Remove `ref` from request body entirely — Rejected: makes client-side logging harder; acceptable
  to include as a cross-check field.

---

## 7. File Size Discipline — FormScanner.svelte Decomposition

**Decision**: Decompose `FormScanner.svelte` into two files:
- `FormScanner.svelte` — camera container, SDK lifecycle (init, create, dispose), event dispatch (~90 lines)
- `ScannerOverlay.svelte` — guidance message display, quality state rendering (~50 lines)

**Rationale**: `FormScanner.svelte` with SDK wiring, error states (permission denied, not
supported, init error), guidance message mapping, quality priority logic, and camera container
HTML was estimated at ~200+ lines — a constitution violation requiring pre-decomposition.

Separating the overlay into its own component also gives it a single responsibility:
"render the guidance message for the current quality state."

**Alternatives considered**:
- Keep everything in `FormScanner.svelte` and add a constitution exception — Rejected: the
  exception process requires explicit written justification; this decomposition is natural and
  achieves SOLID compliance without complexity.
- Further decompose into error-state components — Rejected: permission-denied and not-supported
  error states are small enough (~15 lines each) to stay in `FormScanner.svelte` as conditional
  blocks.

---

## 8. SvelteKit Process Page — `+page.svelte` Decomposition

**Decision**: `[lang]/[process]/+page.svelte` delegates entirely to `FormScanner.svelte`,
`ScanSuccess.svelte`, or `ScanFailure.svelte`. The page file contains only the state machine and
upload call — no rendering HTML beyond the conditional switcher.

**Rationale**: The page `+page.svelte` must stay within 150 lines. Containing state machine
(`scanning | success | failure`), upload call (`uploadScan`), failure recording
(`recordFailedScan`), and a loading overlay while keeping rendering in sub-components is
achievable at ~110 lines.

The `uploadScan` and `recordFailedScan` functions live in a new `$lib/api/scan.ts` client module
(~40 lines) rather than inline in the page — separating the HTTP client from the UI layer.

**Alternatives considered**:
- Inline `fetch()` calls in `+page.svelte` — Rejected: mixing HTTP client logic with UI state
  violates Single Responsibility; also pushes the file over 150 lines.
