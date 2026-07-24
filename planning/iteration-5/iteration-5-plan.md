# Plan: Tax Free Shopper — Iteration 5: Kiosk Shopper Flow

## Dependencies

Builds on Iterations 1, 2, 3, 3b, 4a, and 4b. The following must be in place:

- `packages/frontend/src/routes/+page.server.ts` — root route token validation
- `packages/frontend/src/routes/[lang]/[process]/+page.server.ts` — process route guard
- `packages/frontend/src/routes/[lang]/[process]/+page.svelte` — process shell
- `packages/frontend/src/lib/i18n/messages.ts` — i18n strings
- `packages/api/src/services/jwt.service.ts` — `verifyToken()`

---

## New Files

```
packages/
├── frontend/
│   └── src/
│       └── lib/
│           └── components/
│               └── KioskNextSteps.svelte        ← NEW
│
└── api/
    └── src/
        ├── routes/
        │   └── presence/
        │       └── record.ts                    ← NEW POST /api/presence/record
        ├── services/
        │   └── presence.service.ts              ← NEW
        └── db/
            └── migrations/
                └── 003_create_proof_of_presence.sql ← NEW
```

## Modified Files

```
packages/frontend/src/routes/+page.server.ts              ← add proof of presence recording
packages/frontend/src/lib/i18n/messages.ts                ← add kiosk next steps strings
packages/frontend/src/routes/[lang]/[process]/+page.svelte ← add kiosk-verification branch
```

---

## Database Migration (`003_create_proof_of_presence.sql`)

```sql
CREATE TABLE proof_of_presence (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  airport        VARCHAR(20) NOT NULL,
  kiosk_id       VARCHAR(100) NOT NULL,
  location       VARCHAR(255) NOT NULL,
  qr_instance_id UUID NOT NULL,
  timestamp      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_pop_airport        ON proof_of_presence(airport);
CREATE INDEX idx_pop_kiosk_id       ON proof_of_presence(kiosk_id);
CREATE INDEX idx_pop_qr_instance_id ON proof_of_presence(qr_instance_id);
CREATE INDEX idx_pop_timestamp      ON proof_of_presence(timestamp);
```

---

## Presence Service (`presence.service.ts`)

```typescript
// packages/api/src/services/presence.service.ts
import { db } from '../db/client.js'; // existing db client

export interface ProofOfPresenceRecord {
  airport: string;
  kiosk_id: string;
  location: string;
  qr_instance_id: string;
}

export async function recordPresence(data: ProofOfPresenceRecord): Promise<void> {
  await db.query(
    `INSERT INTO proof_of_presence (airport, kiosk_id, location, qr_instance_id, timestamp)
     VALUES ($1, $2, $3, $4, NOW())`,
    [data.airport, data.kiosk_id, data.location, data.qr_instance_id]
  );
}
```

---

## API: Presence Record Endpoint (`record.ts`)

This endpoint is called from SvelteKit's server-side load function. It uses the internal API key for auth — not the shopper JWT.

```typescript
// packages/api/src/routes/presence/record.ts
import type { FastifyPluginAsync } from 'fastify';
import { recordPresence } from '../../services/presence.service.js';

const presenceRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post('/api/presence/record', {
    schema: {
      headers: {
        type: 'object',
        required: ['x-api-key'],
        properties: {
          'x-api-key': { type: 'string' }
        }
      },
      body: {
        type: 'object',
        required: ['airport', 'kiosk_id', 'location', 'qr_instance_id'],
        properties: {
          airport:        { type: 'string', minLength: 1 },
          kiosk_id:       { type: 'string', minLength: 1 },
          location:       { type: 'string', minLength: 1 },
          qr_instance_id: { type: 'string', minLength: 1 },
        }
      }
    }
  }, async (request, reply) => {
    const apiKey = request.headers['x-api-key'];
    if (apiKey !== process.env.INTERNAL_API_KEY) {
      return reply.status(401).send({ error: 'Unauthorized' });
    }

    const { airport, kiosk_id, location, qr_instance_id } = request.body as ProofOfPresenceRecord;

    await recordPresence({ airport, kiosk_id, location, qr_instance_id });

    return reply.status(201).send({ recorded: true });
  });
};

export default presenceRoute;
```

---

## Updated Root Route (`+page.server.ts`)

The root route already validates the JWT and routes to language selection. This iteration adds proof of presence recording for kiosk tokens only.

```typescript
// packages/frontend/src/routes/+page.server.ts
import { redirect } from '@sveltejs/kit';
import { verifyToken } from '$lib/jwt/validate';
import { VALID_PROCESSES } from '$lib/i18n/languages';
import { PUBLIC_API_BASE_URL, PUBLIC_INTERNAL_API_KEY } from '$env/static/public';

export const load = async ({ url }) => {
  const token = url.searchParams.get('t');

  if (!token) throw redirect(302, '/error');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw redirect(302, '/error');
  }

  if (!VALID_PROCESSES.includes(payload.process)) {
    throw redirect(302, '/error');
  }

  // Record proof of presence for kiosk scans only
  // Awaited with 500ms timeout — never blocks shopper beyond that
  if (payload.process === 'kiosk-verification') {
    try {
      await Promise.race([
        recordProofOfPresence(payload),
        new Promise<void>((_, reject) =>
          setTimeout(() => reject(new Error('Proof of presence timeout')), 500)
        ),
      ]);
    } catch (err) {
      // Log but never surface to shopper — recording failure is not fatal
      console.error('[proof-of-presence] Recording failed:', err);
    }
  }

  return { token, process: payload.process };
};

async function recordProofOfPresence(payload: {
  airport: string;
  kiosk_id: string;
  location: string;
  qr_instance_id: string;
}): Promise<void> {
  const res = await fetch(`${PUBLIC_API_BASE_URL}/api/presence/record`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': PUBLIC_INTERNAL_API_KEY,
    },
    body: JSON.stringify({
      airport: payload.airport,
      kiosk_id: payload.kiosk_id,
      location: payload.location,
      qr_instance_id: payload.qr_instance_id,
    }),
  });

  if (!res.ok) {
    throw new Error(`Presence API returned ${res.status}`);
  }
}
```

**Note on `PUBLIC_INTERNAL_API_KEY`:** In SvelteKit, environment variables prefixed with `PUBLIC_` are exposed to the browser. Since this call is made server-side only (in `+page.server.ts`), it is safer to use a server-only env var (`INTERNAL_API_KEY` without the `PUBLIC_` prefix) accessed via `$env/static/private`. Update accordingly:

```typescript
// Correct import for server-only env vars
import { INTERNAL_API_KEY } from '$env/static/private';
import { API_BASE_URL } from '$env/static/private';
```

---

## Updated i18n Messages (`messages.ts`)

Add the following to the existing `translations` object:

```typescript
// Add to MessageKey type union:
| 'kiosk.success.heading'
| 'kiosk.success.body'
| 'kiosk.success.cta'

// Add to translations.en:
'kiosk.success.heading': "You're all set",
'kiosk.success.body': 'Open the Planet shopper portal to track your refund, add your card details, and check your refund status.',
'kiosk.success.cta': 'Open Shopper Portal',

// All other languages — placeholder translations
// TODO: professional translation required
ar: {
  'kiosk.success.heading': 'أنت جاهز',
  'kiosk.success.body': 'افتح بوابة Planet للمتسوقين لتتبع استردادك وإضافة تفاصيل بطاقتك والتحقق من حالة استردادك.',
  'kiosk.success.cta': 'فتح بوابة المتسوق',
},
// zh-Hans, zh-Hant, ko, pt, es, hi, fr, ja — same pattern, placeholder translations
```

---

## Component: KioskNextSteps (`KioskNextSteps.svelte`)

```svelte
<script lang="ts">
  import { t } from '$lib/i18n/messages';

  export let lang: string;
  export let portalUrl: string; // pre-built with UTM parameters
</script>

<div class="kiosk-next-steps">

  <!-- Planet Logo -->
  <div class="logo" aria-label="Planet">·P</div>

  <!-- Checkmark icon -->
  <div class="checkmark" aria-hidden="true">
    <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="9,12 11,14 15,10"/>
    </svg>
  </div>

  <h1 class="heading">{t(lang, 'kiosk.success.heading')}</h1>

  <p class="body-text">{t(lang, 'kiosk.success.body')}</p>

  <a
    href={portalUrl}
    class="btn-primary"
    aria-label={t(lang, 'kiosk.success.cta')}
  >
    {t(lang, 'kiosk.success.cta')}
  </a>

</div>

<style>
  .kiosk-next-steps {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    min-height: 100vh;
    padding: var(--space-8) var(--space-4);
    background: var(--color-grey-100);
    gap: var(--space-6);
    text-align: center;
  }

  .logo {
    font-size: var(--font-size-2xl);
    font-weight: 700;
    font-family: var(--font-family-display);
    color: var(--color-black);
    letter-spacing: -0.02em;
  }

  .checkmark {
    color: var(--color-black);
  }

  .heading {
    font-size: var(--font-size-3xl);
    font-weight: 700;
    font-family: var(--font-family-display);
    color: var(--color-black);
    margin: 0;
  }

  .body-text {
    font-size: var(--font-size-base);
    color: var(--color-grey-700);
    max-width: 36ch;
    line-height: 1.6;
    margin: 0;
  }

  .btn-primary {
    display: inline-block;
    background: var(--color-black);
    color: var(--color-white);
    border: none;
    border-radius: var(--radius-md);
    padding: var(--space-4) var(--space-8);
    font-size: var(--font-size-lg);
    font-family: var(--font-family-body);
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
    min-width: 200px;
    transition: background var(--transition-fast);
  }

  .btn-primary:hover,
  .btn-primary:focus-visible {
    background: var(--color-grey-700);
    outline: 2px solid var(--color-black);
    outline-offset: 2px;
  }
</style>
```

---

## Updated Process Page Shell (`[lang]/[process]/+page.svelte`)

Add the `kiosk-verification` branch alongside the existing `form-scan` branch:

```svelte
<script lang="ts">
  import { PUBLIC_PORTAL_URL } from '$env/static/public';
  // ... existing imports ...
  import KioskNextSteps from '$lib/components/KioskNextSteps.svelte';

  export let data; // { token, payload, language }

  // Build portal URL with UTM parameters for kiosk process
  function buildPortalUrl(): string {
    const base = PUBLIC_PORTAL_URL;
    const params = new URLSearchParams({
      utm_source: 'kiosk',
      utm_medium: 'qr',
      utm_campaign: 'airport',
      utm_content: `${data.payload.airport}-${data.payload.kiosk_id}`,
    });
    return `${base}?${params.toString()}`;
  }

  // ... existing form-scan state and handlers unchanged ...
</script>

{#if data.payload.process === 'form-scan'}
  <!-- existing form-scan flow — unchanged -->

{:else if data.payload.process === 'kiosk-verification'}
  <KioskNextSteps
    lang={data.language.code}
    portalUrl={buildPortalUrl()}
  />
{/if}
```

---

## Environment Variables

### API (`packages/api/.env`)
```
# Already defined in Iteration 1
INTERNAL_API_KEY=<strong-random-key>
```

### Frontend (`packages/frontend/.env`)
```
# Server-only — use $env/static/private
INTERNAL_API_KEY=<same-value-as-api>
API_BASE_URL=http://localhost:3000

# Already defined
PUBLIC_PORTAL_URL=https://portal.planet.com
```

---

## Test Plan

### Unit Tests (Vitest)

**`KioskNextSteps.test.ts`**
- Renders heading in English: "You're all set"
- Renders body text in English
- Portal link renders with correct `href` containing all 4 UTM parameters
- `utm_content` combines airport and kiosk_id correctly: `LHR-K-007`
- Planet logo rendered
- Checkmark SVG rendered
- Link has correct `aria-label`
- Accessible — no keyboard trap, focus-visible on link

**`messages.test.ts`** (extend existing)
- `t('en', 'kiosk.success.heading')` returns `"You're all set"`
- `t('en', 'kiosk.success.body')` returns correct body text
- `t('en', 'kiosk.success.cta')` returns `'Open Shopper Portal'`
- All 3 new keys defined for all 10 languages

**`+page.server.test.ts`** (extend existing root route tests)
- Valid `kiosk-verification` token triggers `recordProofOfPresence` call
- Valid `form-scan` token does NOT trigger `recordProofOfPresence` call
- `recordProofOfPresence` timeout (>500ms) logs error and does not throw to shopper
- `recordProofOfPresence` API failure logs error and does not throw to shopper
- Shopper is redirected to language selection even when recording fails

**`presence.service.test.ts`**
- `recordPresence()` inserts correct fields into `proof_of_presence` table
- `recordPresence()` throws on DB connection failure

### Integration Tests (Supertest)

**`presence-record.integration.test.ts`**
- `POST /api/presence/record` with valid payload and API key returns `201`
- `POST /api/presence/record` without API key returns `401`
- `POST /api/presence/record` with wrong API key returns `401`
- `POST /api/presence/record` with missing `airport` returns `400`
- `POST /api/presence/record` with missing `kiosk_id` returns `400`
- `POST /api/presence/record` with missing `location` returns `400`
- `POST /api/presence/record` with missing `qr_instance_id` returns `400`
- Successful call creates a row in `proof_of_presence` with correct values
- Multiple calls with same `qr_instance_id` create multiple rows (no uniqueness constraint)

---

## Implementation Notes

- **Server-only env vars.** `INTERNAL_API_KEY` and `API_BASE_URL` must be imported from `$env/static/private` in `+page.server.ts` — not `$env/static/public`. Server-side load functions have access to private env vars. Never expose the internal API key to the browser.
- **`Promise.race` timeout pattern.** The timeout promise uses `reject` not `resolve` — this ensures the race rejects on timeout, triggering the catch block and logging the error. A resolve-based timeout would silently succeed even if the DB write is still in-flight.
- **Multiple records per `qr_instance_id`.** This is intentional — multiple shoppers can scan the same rotating QR within its validity window. There is no unique constraint on `qr_instance_id`. Analytics can count distinct scans per instance.
- **`buildPortalUrl()` in the process shell.** This function is only called for the `kiosk-verification` branch. For `form-scan`, `payload.airport` and `payload.kiosk_id` are undefined — `buildPortalUrl` must not be called in that branch.
- **Proof of presence endpoint auth.** The `POST /api/presence/record` endpoint uses the internal API key — the same key used by the QR generation endpoint from Iteration 1. No new secret needed.
- **UTM content format.** `{airport}-{kiosk_id}` e.g. `LHR-K-007`. If either value contains characters that need URL encoding, `URLSearchParams` handles this automatically. No manual encoding needed.
- **`kiosk-verification` process guard.** The existing process route guard from Iteration 2 (`[lang]/[process]/+page.server.ts`) already validates that `payload.process === params.process`. This means the `kiosk-verification` process page is automatically protected — no additional guard needed.
- **No loading state on next steps page.** The proof of presence is recorded before language selection, so by the time the shopper reaches the next steps page the recording is already complete (or timed out). The next steps page renders immediately with no async operations.
