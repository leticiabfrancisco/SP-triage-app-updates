# Plan: Tax Free Shopper — Iteration 4a: Kiosk Display Core

## Dependencies

Builds on Iterations 1, 2, and 3. The following must be in place:

- `packages/api/src/services/jwt.service.ts` — `signToken()`
- `packages/frontend/src/lib/design-system/tokens.css`
- `packages/frontend/src/routes/error/+page.svelte`
- `packages/frontend/src/routes/+layout.svelte` — must support `data.isKiosk` flag

---

## New Dependencies

### Frontend (`packages/frontend`)
```
qrcode
@types/qrcode
```

### API (`packages/api`)
```
uuid
@types/uuid
```

---

## New Files

```
packages/
├── frontend/
│   └── src/
│       ├── lib/
│       │   ├── kiosk/
│       │   │   ├── kioskLanguages.ts      ← NEW
│       │   │   └── kioskConfig.ts         ← NEW
│       │   └── components/
│       │       └── KioskDisplay.svelte    ← NEW
│       └── routes/
│           └── kiosk/
│               ├── +page.server.ts        ← NEW
│               └── +page.svelte           ← NEW
│
└── api/
    └── src/
        └── routes/
            └── kiosk/
                └── token.ts               ← NEW
```

## Modified Files

```
packages/frontend/src/routes/+layout.svelte   ← suppress consent/footer on kiosk route
```

---

## Kiosk Language Definitions (`kioskLanguages.ts`)

```typescript
// packages/frontend/src/lib/kiosk/kioskLanguages.ts

export interface KioskPhrase {
  lang: string;
  dir: 'ltr' | 'rtl';
  scanSubtitle: string;
  touchToStart: string; // used in iteration 4b sleep screen
}

export const KIOSK_PHRASES: KioskPhrase[] = [
  { lang: 'en',      dir: 'ltr', scanSubtitle: 'Scan to start your tax refund',              touchToStart: 'Touch to start' },
  { lang: 'zh-Hans', dir: 'ltr', scanSubtitle: '扫描二维码开始退税',                           touchToStart: '触摸以开始' },
  { lang: 'zh-Hant', dir: 'ltr', scanSubtitle: '掃描二維碼開始退稅',                           touchToStart: '觸摸以開始' },
  { lang: 'ko',      dir: 'ltr', scanSubtitle: '스캔하여 세금 환급을 시작하세요',                touchToStart: '터치하여 시작' },
  { lang: 'ar',      dir: 'rtl', scanSubtitle: 'امسح للبدء في استرداد ضريبتك',              touchToStart: 'المس للبدء' },
  { lang: 'pt',      dir: 'ltr', scanSubtitle: 'Digitalize para iniciar seu reembolso',     touchToStart: 'Toque para começar' },
  { lang: 'es',      dir: 'ltr', scanSubtitle: 'Escanea para iniciar tu devolución',        touchToStart: 'Toca para empezar' },
  { lang: 'hi',      dir: 'ltr', scanSubtitle: 'अपना टैक्स रिफंड शुरू करने के लिए स्कैन करें', touchToStart: 'शुरू करने के लिए स्पर्श करें' },
  { lang: 'fr',      dir: 'ltr', scanSubtitle: 'Scannez pour commencer votre remboursement', touchToStart: 'Touchez pour commencer' },
  { lang: 'ja',      dir: 'ltr', scanSubtitle: 'スキャンして税金還付を開始',                    touchToStart: 'タッチして開始' },
];
```

---

## Kiosk Config (`kioskConfig.ts`)

```typescript
// packages/frontend/src/lib/kiosk/kioskConfig.ts
import { PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS } from '$env/static/public';

// Timing constants — used by both 4a and 4b
export const SUBTITLE_ROTATION_MS = 3000;  // 3 seconds between subtitle changes
export const QR_FADE_MS = 400;             // QR fade transition duration
export const SUBTITLE_FADE_MS = 300;       // Subtitle fade transition duration
export const OFFLINE_RETRY_MS = 5000;      // Retry interval when no token available

// Sleep timeout — used in iteration 4b
export const KIOSK_SLEEP_TIMEOUT_MS =
  parseInt(PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS ?? '600', 10) * 1000;
```

---

## Route: Kiosk Page Server (`+page.server.ts`)

```typescript
// packages/frontend/src/routes/kiosk/+page.server.ts
import { redirect } from '@sveltejs/kit';

export const load = async ({ url }) => {
  const airport  = url.searchParams.get('airport')?.trim();
  const location = url.searchParams.get('location')?.trim();
  const kioskId  = url.searchParams.get('kiosk_id')?.trim();

  if (!airport || !location || !kioskId) {
    throw redirect(302, '/error');
  }

  return {
    airport,
    location,
    kioskId,
    isKiosk: true, // suppresses consent banner and GDPR footer in root layout
  };
};
```

---

## Route: Kiosk Page Shell (`+page.svelte`)

```svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import KioskDisplay from '$lib/components/KioskDisplay.svelte';
  import { OFFLINE_RETRY_MS } from '$lib/kiosk/kioskConfig';

  export let data; // { airport, location, kioskId, isKiosk }

  let qrUrl = '';
  let isOnline = true;
  let ready = false;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  async function fetchToken(): Promise<string | null> {
    try {
      const params = new URLSearchParams({
        airport: data.airport,
        location: data.location,
        kiosk_id: data.kioskId,
      });
      const res = await fetch(`/api/kiosk/token?${params}`);
      if (!res.ok) return null;
      const json = await res.json();
      isOnline = true;
      return json.url;
    } catch {
      isOnline = false;
      return null;
    }
  }

  async function initialise() {
    const url = await fetchToken();
    if (url) {
      qrUrl = url;
      ready = true;
    } else {
      // No token yet — retry
      retryTimer = setTimeout(initialise, OFFLINE_RETRY_MS);
    }
  }

  // Called by KioskDisplay on each rotation to get the next URL
  async function handleRotation(): Promise<string> {
    const url = await fetchToken();
    return url ?? qrUrl; // fall back to current URL if fetch fails
  }

  onMount(() => {
    if (browser) initialise();
  });

  onDestroy(() => {
    if (retryTimer) clearTimeout(retryTimer);
  });
</script>

<div class="kiosk-shell">
  {#if !ready}
    <p class="starting-up">Starting up…</p>
  {:else}
    <KioskDisplay
      {qrUrl}
      {isOnline}
      onRotate={handleRotation}
    />
  {/if}
</div>

<style>
  .kiosk-shell {
    width: 100vw;
    height: 100vh;
    background: var(--color-white);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .starting-up {
    color: var(--color-grey-400);
    font-size: var(--font-size-lg);
    font-family: var(--font-family-body);
  }
</style>
```

---

## Component: KioskDisplay (`KioskDisplay.svelte`)

```svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import QRCode from 'qrcode';
  import { KIOSK_PHRASES } from '$lib/kiosk/kioskLanguages';
  import { QR_FADE_MS, SUBTITLE_FADE_MS, SUBTITLE_ROTATION_MS } from '$lib/kiosk/kioskConfig';

  export let qrUrl: string;
  export let isOnline: boolean;
  export let onRotate: () => Promise<string>;

  // QR state
  let qrDataUrl = '';
  let qrVisible = true;
  let countdown = 0;
  let rotationSeconds = 20; // updated from API; used to reset countdown

  // Subtitle state
  let subtitleIndex = 0;
  let subtitleVisible = true;
  $: currentPhrase = KIOSK_PHRASES[subtitleIndex];

  // Timers
  let countdownTimer: ReturnType<typeof setInterval> | null = null;
  let subtitleTimer: ReturnType<typeof setInterval> | null = null;

  // Generate QR image from URL
  async function generateQr(url: string) {
    const size = Math.min(window.innerHeight * 0.6, window.innerWidth * 0.6);
    qrDataUrl = await QRCode.toDataURL(url, {
      width: size,
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
    });
  }

  // Rotate QR: fade out → fetch → generate → fade in
  async function rotateQr() {
    qrVisible = false;
    await new Promise(r => setTimeout(r, QR_FADE_MS));

    const newUrl = await onRotate();
    await generateQr(newUrl);
    countdown = rotationSeconds;

    qrVisible = true;
  }

  // Start countdown — ticks every second, triggers rotation on zero
  function startCountdown() {
    if (countdownTimer) clearInterval(countdownTimer);
    countdownTimer = setInterval(async () => {
      countdown--;
      if (countdown <= 0) await rotateQr();
    }, 1000);
  }

  // Rotate subtitle: fade out → advance → fade in
  async function rotateSubtitle() {
    subtitleVisible = false;
    await new Promise(r => setTimeout(r, SUBTITLE_FADE_MS));
    subtitleIndex = (subtitleIndex + 1) % KIOSK_PHRASES.length;
    subtitleVisible = true;
  }

  onMount(async () => {
    if (!browser) return;
    await generateQr(qrUrl);
    countdown = rotationSeconds;
    startCountdown();
    subtitleTimer = setInterval(rotateSubtitle, SUBTITLE_ROTATION_MS);
  });

  // Re-generate QR when parent updates qrUrl (e.g. after wake in 4b)
  $: if (browser && qrUrl) generateQr(qrUrl);

  onDestroy(() => {
    if (countdownTimer) clearInterval(countdownTimer);
    if (subtitleTimer) clearInterval(subtitleTimer);
  });
</script>

<div class="kiosk-display">

  <!-- Planet Logo -->
  <div class="kiosk-logo" aria-label="Planet">·P</div>

  <!-- QR Code -->
  <div class="qr-wrapper" class:visible={qrVisible}>
    {#if qrDataUrl}
      <img
        src={qrDataUrl}
        alt="Scan this QR code to start your tax refund"
        class="qr-image"
      />
    {/if}
  </div>

  <!-- Countdown -->
  <div class="countdown" aria-live="off" aria-atomic="true">{countdown}s</div>

  <!-- Rotating subtitle -->
  <div
    class="subtitle"
    class:visible={subtitleVisible}
    dir={currentPhrase.dir}
    lang={currentPhrase.lang}
  >
    {currentPhrase.scanSubtitle}
  </div>

  <!-- Staff-facing connectivity indicator -->
  <div
    class="connectivity-dot"
    class:online={isOnline}
    class:offline={!isOnline}
    title={isOnline ? 'Online' : 'Using cached QR'}
    aria-hidden="true"
  ></div>

</div>

<style>
  .kiosk-display {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100vh;
    width: 100vw;
    gap: var(--space-6);
    padding: var(--space-8);
    box-sizing: border-box;
    background: var(--color-white);
  }

  .kiosk-logo {
    font-size: var(--font-size-2xl);
    font-weight: 700;
    font-family: var(--font-family-display);
    color: var(--color-black);
    letter-spacing: -0.02em;
  }

  /* QR fade transition */
  .qr-wrapper {
    opacity: 0;
    transition: opacity 400ms ease;
  }
  .qr-wrapper.visible {
    opacity: 1;
  }

  .qr-image {
    width: 60vh;
    height: 60vh;
    max-width: 60vw;
    max-height: 60vw;
    display: block;
  }

  .countdown {
    font-size: var(--font-size-xl);
    color: var(--color-grey-400);
    font-family: var(--font-family-body);
    font-variant-numeric: tabular-nums;
  }

  /* Subtitle fade transition */
  .subtitle {
    font-size: var(--font-size-xl);
    font-family: var(--font-family-body);
    color: var(--color-grey-700);
    text-align: center;
    max-width: 60ch;
    opacity: 0;
    transition: opacity 300ms ease;
  }
  .subtitle.visible {
    opacity: 1;
  }

  /* Staff connectivity dot — unobtrusive, bottom-right corner */
  .connectivity-dot {
    position: fixed;
    bottom: var(--space-4);
    right: var(--space-4);
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .connectivity-dot.online  { background: #22c55e; }
  .connectivity-dot.offline { background: #f59e0b; }
</style>
```

---

## Root Layout Update (`+layout.svelte`)

Add `isKiosk` check to suppress consent banner and GDPR footer:

```svelte
<script lang="ts">
  import CookieConsent from '$lib/components/CookieConsent.svelte';
  import GdprFooter from '$lib/components/GdprFooter.svelte';
  export let data;
</script>

<slot />

{#if !data.isKiosk}
  <CookieConsent />
  <GdprFooter />
{/if}
```

The `isKiosk` flag defaults to `undefined` (falsy) on all non-kiosk routes — no changes needed to other page server files.

---

## API: Kiosk Token Endpoint (`token.ts`)

```typescript
// packages/api/src/routes/kiosk/token.ts
import type { FastifyPluginAsync } from 'fastify';
import { signToken } from '../../services/jwt.service.js';
import { v4 as uuidv4 } from 'uuid';

const ROTATION_SECONDS = parseInt(process.env.KIOSK_ROTATION_SECONDS ?? '20', 10);
const BASE_URL = process.env.SHOPPER_BASE_URL ?? 'https://shopper.planet.com';

const kioskTokenRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get('/api/kiosk/token', {
    schema: {
      querystring: {
        type: 'object',
        required: ['airport', 'location', 'kiosk_id'],
        properties: {
          airport:  { type: 'string', minLength: 1 },
          location: { type: 'string', minLength: 1 },
          kiosk_id: { type: 'string', minLength: 1 },
        },
      },
    },
  }, async (request, reply) => {
    const { airport, location, kiosk_id } = request.query as {
      airport: string;
      location: string;
      kiosk_id: string;
    };

    const token = signToken(
      {
        process: 'kiosk-verification',
        airport,
        location,
        kiosk_id,
        qr_instance_id: uuidv4(),
      },
      `${ROTATION_SECONDS}s`
    );

    return reply.send({
      url: `${BASE_URL}/?t=${token}`,
      expiresIn: ROTATION_SECONDS,
    });
  });
};

export default kioskTokenRoute;
```

---

## Environment Variables

### API (`packages/api/.env`)
```
KIOSK_ROTATION_SECONDS=20
```

### Frontend (`packages/frontend/.env`)
```
PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=600   # Used in iteration 4b — defined here for completeness
```

---

## Test Plan

### Unit Tests (Vitest)

**`kioskLanguages.test.ts`**
- `KIOSK_PHRASES` has exactly 10 entries
- Each phrase has `lang`, `dir`, `scanSubtitle`, `touchToStart`
- Arabic entry has `dir: 'rtl'`
- All other entries have `dir: 'ltr'`
- No entry has an empty `scanSubtitle` or `touchToStart`

**`kioskConfig.test.ts`**
- `KIOSK_SLEEP_TIMEOUT_MS` defaults to `600000` when env var is unset
- `KIOSK_SLEEP_TIMEOUT_MS` correctly parses a custom value
- `SUBTITLE_ROTATION_MS` is `3000`
- `QR_FADE_MS` is `400`
- `SUBTITLE_FADE_MS` is `300`

**`kiosk/+page.server.test.ts`**
- Redirects to `/error` when `airport` is missing
- Redirects to `/error` when `location` is missing
- Redirects to `/error` when `kiosk_id` is missing
- Redirects to `/error` when any param is empty string
- Returns `{ airport, location, kioskId, isKiosk: true }` when all params valid

**`KioskDisplay.test.ts`** (use `vi.useFakeTimers()`)
- QR image renders when `qrDataUrl` is set
- Countdown decrements by 1 each second
- `onRotate` is called when countdown reaches zero
- `qrVisible` goes `false` then `true` during rotation (fade cycle)
- Subtitle index advances after `SUBTITLE_ROTATION_MS`
- `subtitleVisible` goes `false` then `true` during subtitle rotation
- All intervals cleared on component destroy

### Integration Tests (Supertest)

**`kiosk-token.integration.test.ts`**
- `GET /api/kiosk/token?airport=LHR&location=Terminal5&kiosk_id=K-007` returns `200`
- Response body contains `url` and `expiresIn`
- `url` contains a `t` query parameter with a valid JWT
- Decoded JWT contains `process`, `airport`, `location`, `kiosk_id`, `qr_instance_id`
- `qr_instance_id` is a valid UUID and differs between two consecutive requests
- `expiresIn` equals `KIOSK_ROTATION_SECONDS` env var value
- Missing `airport` returns `400`
- Missing `location` returns `400`
- Missing `kiosk_id` returns `400`
- Empty string `airport` returns `400`

---

## Implementation Notes

- **`isKiosk` propagation.** SvelteKit layout data flows from parent to child. Setting `isKiosk: true` in `kiosk/+page.server.ts` makes it available in `+layout.svelte` via `data.isKiosk`. No changes to other route server files needed — `isKiosk` will be `undefined` (falsy) everywhere else.
- **QR size calculation.** `Math.min(window.innerHeight * 0.6, window.innerWidth * 0.6)` ensures the QR fits on portrait tablets and landscape kiosk monitors. The CSS `max-width: 60vw` and `max-height: 60vw` provide a CSS safety net in case the JS calculation runs before layout is complete.
- **`rotationSeconds` in KioskDisplay.** Currently hardcoded to `20` in the component. The `expiresIn` value from the API response could be used to sync this in a future iteration. For now, the API and frontend env vars should be set to the same value.
- **Reactive `qrUrl` watch.** The `$: if (browser && qrUrl) generateQr(qrUrl)` statement re-generates the QR image whenever the parent updates `qrUrl`. In 4a this only fires on initial load. In 4b it will also fire on wake.
- **`vi.useFakeTimers()`** is essential for `KioskDisplay.test.ts`. Use `vi.advanceTimersByTime(1000)` to simulate countdown ticks without real waiting.
- **No API key required on kiosk token endpoint.** Kiosk tokens are short-lived (20 seconds) and contain no sensitive data. The endpoint is low-risk without auth. Rate limiting via Azure Front Door (established in cross-cutting concerns) provides sufficient protection.
- **`uuid` package.** Add to API: `pnpm add uuid && pnpm add -D @types/uuid`.
