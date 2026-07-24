# Plan: Tax Free Shopper — Process 1: Form Scan

## Dependencies

This iteration builds on Iterations 1 and 2. The following must be in place:

- `packages/api/src/services/jwt.service.ts` — `verifyToken()`
- `packages/frontend/src/lib/design-system/tokens.css`
- `packages/frontend/src/routes/[lang]/[process]/+page.server.ts` — process route guard
- `packages/frontend/src/lib/i18n/languages.ts` — language definitions

---

## New Dependencies

### Frontend (`packages/frontend`)
```
scanbot-web-sdk
vite-plugin-static-copy
```

### API (`packages/api`)
```
@azure/storage-blob
@fastify/multipart
```

---

## New Files

```
packages/
├── frontend/
│   └── src/
│       ├── lib/
│       │   ├── i18n/
│       │   │   └── messages.ts              # i18n strings for success/error/portal UI
│       │   ├── scanbot/
│       │   │   ├── scanner.ts               # SDK singleton initialisation
│       │   │   ├── palette.ts               # Planet RTU UI colour palette
│       │   │   └── localization.ts          # RTU UI string localisation (all 10 languages)
│       │   └── components/
│       │       ├── FormScanner.svelte        # RTU UI launcher + error handling
│       │       ├── ScanSuccess.svelte        # Success confirmation
│       │       ├── ScanAlreadyScanned.svelte # Already scanned blocker
│       │       └── ScanError.svelte          # Error / retry state
│       └── routes/
│           └── [lang]/
│               └── [process]/
│                   └── +page.svelte          # Process shell page
│
└── api/
    └── src/
        ├── routes/
        │   └── scan/
        │       └── upload.ts                # POST /api/scan/upload
        ├── services/
        │   ├── blob.service.ts              # Azure Blob Storage upload
        │   └── scan.service.ts             # Database scan record creation
        └── db/
            └── migrations/
                └── 001_create_scans_table.sql
```

---

## Vite Configuration (`vite.config.ts`)

SvelteKit uses Vite. The Scanbot WASM engine files must be copied to the `static/wasm/` folder at build time so the browser can load them from the same origin. This is required — the CDN approach is only for quick prototyping and is not reliable.

Use the `document-scanner` flavor — it is significantly smaller than `complete` and covers all features needed for this iteration (document scanning, image filters).

```typescript
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig({
  plugins: [
    sveltekit(),
    viteStaticCopy({
      targets: [
        {
          // document-scanner flavor only — smaller than 'complete', covers all needed features
          src: 'node_modules/scanbot-web-sdk/bundle/bin/document-scanner/*',
          dest: 'wasm'
        }
      ],
      structured: false
    })
  ]
});
```

Add a `postinstall` script to `packages/frontend/package.json` to keep engine files in sync after SDK updates:

```json
{
  "scripts": {
    "postinstall": "cp -R node_modules/scanbot-web-sdk/bundle/bin/document-scanner/* static/wasm/"
  }
}
```

---

## Database Schema (`001_create_scans_table.sql`)

```sql
CREATE TABLE scans (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref            VARCHAR(255) NOT NULL,
  process        VARCHAR(100) NOT NULL,
  outcome        VARCHAR(20) NOT NULL CHECK (outcome IN ('success', 'failure')),
  failure_reason VARCHAR(100) NULL,
  blob_url       TEXT NULL,
  timestamp      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_scans_ref ON scans(ref);
CREATE INDEX idx_scans_timestamp ON scans(timestamp);
```

---

## Scanbot SDK Singleton (`scanner.ts`)

SvelteKit is SSR-based. The SDK must be dynamically imported inside `onMount` — a top-level import will be bundled into the server render and crash on startup.

```typescript
// packages/frontend/src/lib/scanbot/scanner.ts
import { browser } from '$app/environment';
import type ScanbotSDKType from 'scanbot-web-sdk/ui';

let sdkInstance: ScanbotSDKType | null = null;

export async function getSdk(): Promise<ScanbotSDKType> {
  if (!browser) throw new Error('Scanbot SDK can only be initialised in the browser');
  if (sdkInstance) return sdkInstance;

  // Dynamic import prevents SSR bundling
  // RTU UI requires /ui import — not the base package
  const ScanbotSDK = (await import('scanbot-web-sdk/ui')).default;

  sdkInstance = await ScanbotSDK.initialize({
    licenseKey: import.meta.env.PUBLIC_SCANBOT_LICENSE_KEY ?? '',
    // Self-hosted WASM files — copied to static/wasm/ by vite-plugin-static-copy
    // document-scanner flavor: smaller than 'complete', covers document scanning + image filters
    enginePath: '/wasm/',
  });

  return sdkInstance;
}

export async function checkLicense(sdk: ScanbotSDKType): Promise<boolean> {
  const licenseInfo = await sdk.getLicenseInfo();
  return licenseInfo.isValid();
}
```

---

## Planet RTU UI Palette (`palette.ts`)

```typescript
// packages/frontend/src/lib/scanbot/palette.ts
import type { UIConfig } from 'scanbot-web-sdk/@types';

export function applyPlanetPalette(config: UIConfig.DocumentScanningFlow): void {
  const palette = config.palette;
  palette.sbColorPrimary = '#000000';
  palette.sbColorPrimaryDisabled = '#F5F5F5';
  palette.sbColorNegative = '#FF3737';
  palette.sbColorPositive = '#000000';
  palette.sbColorWarning = '#404040';
  palette.sbColorSecondary = '#F5F5F5';
  palette.sbColorSecondaryDisabled = '#E5E5E5';
  palette.sbColorOnPrimary = '#FFFFFF';
  palette.sbColorOnSecondary = '#000000';
  palette.sbColorSurface = '#FFFFFF';
  palette.sbColorOutline = '#E5E5E5';
  palette.sbColorOnSurfaceVariant = '#404040';
  palette.sbColorOnSurface = '#000000';
  palette.sbColorSurfaceLow = '#26000000';
  palette.sbColorSurfaceHigh = '#7A000000';
  palette.sbColorModalOverlay = '#A3000000';
}
```

---

## RTU UI String Localisation (`localization.ts`)

```typescript
// packages/frontend/src/lib/scanbot/localization.ts
import type { UIConfig } from 'scanbot-web-sdk/@types';

const scannerStrings: Record<string, Partial<UIConfig.DocumentScanningFlow['localization']>> = {
  en: {
    cameraTopBarTitle: 'Scan Your Form',
    cameraUserGuidanceNoDocumentFound: 'Point camera at your form',
    cameraUserGuidanceTooDark: 'Move to a brighter area',
    cameraUserGuidanceTooSmall: 'Move closer to the form',
    cameraUserGuidanceTooBig: 'Move further away',
    cameraUserGuidanceOkTooUnsharp: 'Hold steady',
    cameraUserGuidanceOkBadAngles: 'Straighten the form',
    reviewScreenSubmitButtonTitle: 'Submit',
  },
  ar: {
    // TODO: professional translation required
    cameraTopBarTitle: 'امسح نموذجك',
    cameraUserGuidanceNoDocumentFound: 'وجّه الكاميرا نحو النموذج',
    cameraUserGuidanceTooDark: 'انتقل إلى مكان أكثر إضاءة',
    cameraUserGuidanceTooSmall: 'اقترب أكثر من النموذج',
    cameraUserGuidanceTooBig: 'ابتعد قليلاً',
    cameraUserGuidanceOkTooUnsharp: 'حافظ على ثبات الجهاز',
    cameraUserGuidanceOkBadAngles: 'قوّم النموذج',
    reviewScreenSubmitButtonTitle: 'إرسال',
  },
  'zh-Hans': {
    // TODO: professional translation required
    cameraTopBarTitle: '扫描您的表格',
    cameraUserGuidanceNoDocumentFound: '将相机对准表格',
    cameraUserGuidanceTooDark: '请移至光线更好的地方',
    cameraUserGuidanceTooSmall: '请靠近表格',
    cameraUserGuidanceTooBig: '请稍微远离',
    cameraUserGuidanceOkTooUnsharp: '请保持稳定',
    cameraUserGuidanceOkBadAngles: '请将表格摆正',
    reviewScreenSubmitButtonTitle: '提交',
  },
  'zh-Hant': {
    // TODO: professional translation required
    cameraTopBarTitle: '掃描您的表格',
    cameraUserGuidanceNoDocumentFound: '將相機對準表格',
    cameraUserGuidanceTooDark: '請移至光線更好的地方',
    cameraUserGuidanceTooSmall: '請靠近表格',
    cameraUserGuidanceTooBig: '請稍微遠離',
    cameraUserGuidanceOkTooUnsharp: '請保持穩定',
    cameraUserGuidanceOkBadAngles: '請將表格擺正',
    reviewScreenSubmitButtonTitle: '提交',
  },
  ko: {
    // TODO: professional translation required
    cameraTopBarTitle: '양식 스캔',
    cameraUserGuidanceNoDocumentFound: '카메라를 양식에 맞추세요',
    cameraUserGuidanceTooDark: '더 밝은 곳으로 이동하세요',
    cameraUserGuidanceTooSmall: '양식에 더 가까이 이동하세요',
    cameraUserGuidanceTooBig: '조금 멀리 이동하세요',
    cameraUserGuidanceOkTooUnsharp: '흔들리지 않게 유지하세요',
    cameraUserGuidanceOkBadAngles: '양식을 똑바로 놓으세요',
    reviewScreenSubmitButtonTitle: '제출',
  },
  pt: {
    // TODO: professional translation required
    cameraTopBarTitle: 'Digitalizar formulário',
    cameraUserGuidanceNoDocumentFound: 'Aponte a câmera para o formulário',
    cameraUserGuidanceTooDark: 'Mova-se para um local mais iluminado',
    cameraUserGuidanceTooSmall: 'Aproxime-se do formulário',
    cameraUserGuidanceTooBig: 'Afaste-se um pouco',
    cameraUserGuidanceOkTooUnsharp: 'Mantenha firme',
    cameraUserGuidanceOkBadAngles: 'Endireite o formulário',
    reviewScreenSubmitButtonTitle: 'Enviar',
  },
  es: {
    // TODO: professional translation required
    cameraTopBarTitle: 'Escanear formulario',
    cameraUserGuidanceNoDocumentFound: 'Apunte la cámara al formulario',
    cameraUserGuidanceTooDark: 'Muévase a un lugar más iluminado',
    cameraUserGuidanceTooSmall: 'Acérquese al formulario',
    cameraUserGuidanceTooBig: 'Aléjese un poco',
    cameraUserGuidanceOkTooUnsharp: 'Mantenga firme',
    cameraUserGuidanceOkBadAngles: 'Enderece el formulario',
    reviewScreenSubmitButtonTitle: 'Enviar',
  },
  hi: {
    // TODO: professional translation required
    cameraTopBarTitle: 'फॉर्म स्कैन करें',
    cameraUserGuidanceNoDocumentFound: 'कैमरा फॉर्म की ओर करें',
    cameraUserGuidanceTooDark: 'अधिक रोशनी वाली जगह जाएं',
    cameraUserGuidanceTooSmall: 'फॉर्म के करीब जाएं',
    cameraUserGuidanceTooBig: 'थोड़ा दूर जाएं',
    cameraUserGuidanceOkTooUnsharp: 'स्थिर रहें',
    cameraUserGuidanceOkBadAngles: 'फॉर्म को सीधा करें',
    reviewScreenSubmitButtonTitle: 'सबमिट',
  },
  fr: {
    // TODO: professional translation required
    cameraTopBarTitle: 'Scanner le formulaire',
    cameraUserGuidanceNoDocumentFound: 'Pointez la caméra vers le formulaire',
    cameraUserGuidanceTooDark: 'Déplacez-vous dans un endroit plus lumineux',
    cameraUserGuidanceTooSmall: 'Rapprochez-vous du formulaire',
    cameraUserGuidanceTooBig: 'Éloignez-vous un peu',
    cameraUserGuidanceOkTooUnsharp: 'Restez immobile',
    cameraUserGuidanceOkBadAngles: 'Redressez le formulaire',
    reviewScreenSubmitButtonTitle: 'Soumettre',
  },
  ja: {
    // TODO: professional translation required
    cameraTopBarTitle: 'フォームをスキャン',
    cameraUserGuidanceNoDocumentFound: 'カメラをフォームに向けてください',
    cameraUserGuidanceTooDark: '明るい場所に移動してください',
    cameraUserGuidanceTooSmall: 'フォームに近づいてください',
    cameraUserGuidanceTooBig: '少し離れてください',
    cameraUserGuidanceOkTooUnsharp: '静止してください',
    cameraUserGuidanceOkBadAngles: 'フォームをまっすぐにしてください',
    reviewScreenSubmitButtonTitle: '送信',
  },
};

export function applyScannerLocalization(
  config: UIConfig.DocumentScanningFlow,
  lang: string
): void {
  const strings = scannerStrings[lang] ?? scannerStrings['en'];
  Object.assign(config.localization, strings);
}
```

---

## Component: FormScanner (`FormScanner.svelte`)

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import { browser } from '$app/environment';
  import { createEventDispatcher } from 'svelte';
  import { getSdk, checkLicense } from '$lib/scanbot/scanner';
  import { applyPlanetPalette } from '$lib/scanbot/palette';
  import { applyScannerLocalization } from '$lib/scanbot/localization';

  export let lang: string;

  // Error types correspond to Scanbot SDK named errors
  type ScanError =
    | { type: 'permission'; recoverable: true }
    | { type: 'unsupported'; recoverable: false }
    | { type: 'no-camera'; recoverable: false }
    | { type: 'license'; recoverable: false }
    | { type: 'engine-error'; recoverable: false }  // WASM load failure — non-recoverable
    | { type: 'unknown'; recoverable: true };

  const dispatch = createEventDispatcher<{
    captured: string;   // base64 JPEG string
    cancelled: void;
    error: ScanError;
  }>();

  onMount(async () => {
    if (!browser) return;

    // Catch engine load failures separately — non-recoverable, distinct from SDK scanner errors
    let ScanbotSDK: Awaited<ReturnType<typeof getSdk>>;
    try {
      ScanbotSDK = await getSdk();
    } catch {
      dispatch('error', { type: 'engine-error', recoverable: false });
      return;
    }

    try {
      // Check license validity before launching — SDK has no internal expiry check
      const licenseValid = await checkLicense(ScanbotSDK);
      if (!licenseValid) {
        dispatch('error', { type: 'license', recoverable: false });
        return;
      }

      // Build DocumentScanningFlow configuration
      const config = new ScanbotSDK.UI.Config.DocumentScanningFlow();

      // Single-page scanning — no intro, no review
      config.outputSettings.pagesScanLimit = 1;
      config.screens.camera.introduction.showAutomatically = false;
      config.screens.review.enabled = false;

      // A4 viewfinder — guides the shopper to align the form
      // Acknowledgement is NONE because the viewfinder handles alignment automatically
      config.screens.camera.viewFinder.visible = true;
      config.screens.camera.viewFinder.aspectRatio =
        new ScanbotSDK.Config.AspectRatio({ height: 297, width: 210 });
      config.screens.camera.viewFinder.style.strokeColor = '#FFFFFF';
      config.screens.camera.viewFinder.style.strokeWidth = 3;
      config.screens.camera.viewFinder.style.cornerRadius = 10;
      config.screens.camera.acknowledgement.acknowledgementMode = 'NONE';

      // NOTE: videoConstraints are intentionally not restricted.
      // 70%+ of traffic is from iPhones which handle 4K well and benefit from higher quality.
      // If performance issues are reported on specific low-end Android devices, add:
      // config.videoConstraints = { width: { ideal: 1920 }, height: { ideal: 1080 } };

      // Apply Planet brand palette and localised strings
      applyPlanetPalette(config);
      applyScannerLocalization(config, lang);

      // Launch RTU UI — awaits until scanning is complete or cancelled
      const result = await ScanbotSDK.UI.createDocumentScanner(config);

      if (!result) {
        // Shopper tapped back/cancel — return to scanning state silently
        dispatch('cancelled');
        return;
      }

      // Extract image — do NOT clone the document object
      const page = result.document.pages[0];
      const documentImage = page?.documentImage;

      if (!documentImage) {
        // Auto-crop failed to produce an image
        dispatch('error', { type: 'unknown', recoverable: true });
        return;
      }

      // Export as base64 JPEG then immediately release the reference
      const imageData = await documentImage.toBase64String('image/jpeg');
      // Release reference — do not store document/page/image in component state
      dispatch('captured', imageData);

    } catch (err: unknown) {
      // Handle Scanbot named error types
      const name = (err as Error)?.name ?? '';
      if (name === 'MediaPermissionError') {
        dispatch('error', { type: 'permission', recoverable: true });
      } else if (name === 'UnsupportedMediaDevicesError') {
        dispatch('error', { type: 'unsupported', recoverable: false });
      } else if (name === 'MediaNotAvailableError') {
        dispatch('error', { type: 'no-camera', recoverable: false });
      } else if (name === 'LicenseError') {
        dispatch('error', { type: 'license', recoverable: false });
      } else {
        dispatch('error', { type: 'unknown', recoverable: true });
      }
    }
  });
</script>
<!-- RTU UI renders its own full-screen overlay — no HTML needed here -->
```

---

## Component: ScanSuccess (`ScanSuccess.svelte`)

```svelte
<script lang="ts">
  export let lang: string;
  export let portalUrl: string;
  import { t } from '$lib/i18n/messages';
</script>

<div class="scan-success">
  <div class="icon" aria-hidden="true">✓</div>
  <h1>{t(lang, 'success.title')}</h1>
  <p>{t(lang, 'success.next_steps')}</p>
  <a href={portalUrl} class="btn-primary">{t(lang, 'success.cta')}</a>
</div>
```

---

## Component: ScanError (`ScanError.svelte`)

```svelte
<script lang="ts">
  import { t } from '$lib/i18n/messages';
  export let lang: string;
  export let errorType: string;
  export let recoverable: boolean;
  export let onRetry: (() => void) | undefined = undefined;
</script>

<div class="scan-error">
  <div class="icon" aria-hidden="true">!</div>
  <h1>{t(lang, 'error.title')}</h1>
  <p>{t(lang, `error.${errorType}`)}</p>
  {#if recoverable && onRetry}
    <button class="btn-primary" on:click={onRetry}>{t(lang, 'error.retry')}</button>
  {/if}
</div>
```

---

## Process Page Shell (`[lang]/[process]/+page.svelte`)

```svelte
<script lang="ts">
  import { PUBLIC_PORTAL_URL } from '$env/static/public';
  import FormScanner from '$lib/components/FormScanner.svelte';
  import ScanSuccess from '$lib/components/ScanSuccess.svelte';
  import ScanAlreadyScanned from '$lib/components/ScanAlreadyScanned.svelte';
  import ScanError from '$lib/components/ScanError.svelte';
  import { t } from '$lib/i18n/messages';

  export let data; // { token, payload, language, alreadyScanned } from +page.server.ts

  type State = 'scanning' | 'uploading' | 'success' | 'error';
  let state: State = 'scanning';
  let errorType = 'unknown';
  let errorRecoverable = true;

  async function handleCapture(imageData: string) {
    state = 'uploading';
    try {
      const res = await fetch('/api/scan/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${data.token}`,
        },
        body: JSON.stringify({
          image: imageData,
          ref: data.payload.ref,
          process: data.payload.process,
        }),
      });
      if (res.ok) {
        state = 'success';
        // Prevent back navigation re-exposing the scan-ready state
        history.replaceState(null, '', window.location.href);
      } else {
        state = 'error';
        errorType = 'upload';
        errorRecoverable = true;
      }
    } catch {
      state = 'error';
      errorType = 'upload';
      errorRecoverable = true;
    }
  }

  function handleCancelled() {
    state = 'scanning';
  }

  function handleError(e: CustomEvent<{ type: string; recoverable: boolean }>) {
    errorType = e.detail.type;
    errorRecoverable = e.detail.recoverable;
    state = 'error';
  }

  function handleRetry() {
    state = 'scanning';
  }
</script>

{#if data.payload.process === 'form-scan'}
  {#if data.alreadyScanned}
    <ScanAlreadyScanned lang={data.language.code} />
  {:else if state === 'scanning' || state === 'uploading'}
    <FormScanner
      lang={data.language.code}
      on:captured={(e) => handleCapture(e.detail)}
      on:cancelled={handleCancelled}
      on:error={handleError}
    />
    {#if state === 'uploading'}
      <div class="upload-overlay" aria-live="polite" aria-busy="true">
        {t(data.language.code, 'upload.loading')}
      </div>
    {/if}
  {:else if state === 'success'}
    <ScanSuccess lang={data.language.code} portalUrl={PUBLIC_PORTAL_URL} />
  {:else if state === 'error'}
    <ScanError
      lang={data.language.code}
      {errorType}
      recoverable={errorRecoverable}
      onRetry={errorRecoverable ? handleRetry : undefined}
    />
  {/if}
{/if}
```

---

## i18n Messages (`messages.ts`)

```typescript
// packages/frontend/src/lib/i18n/messages.ts
export type MessageKey =
  | 'success.title' | 'success.next_steps' | 'success.cta'
  | 'error.title' | 'error.retry'
  | 'error.permission' | 'error.unsupported' | 'error.no-camera'
  | 'error.license' | 'error.unknown' | 'error.upload' | 'error.engine-error'
  | 'upload.loading'
  | 'already_scanned.title' | 'already_scanned.message';

type Messages = Record<MessageKey, string>;
type TranslationMap = Record<string, Messages>;

export const translations: TranslationMap = {
  en: {
    'success.title': 'Form scanned successfully',
    'success.next_steps': 'Open the Planet shopper portal to complete your tax refund.',
    'success.cta': 'Open Shopper Portal',
    'error.title': 'Something went wrong',
    'error.retry': 'Try again',
    'error.permission': 'Camera access is needed to scan your form. Please enable it in your browser settings.',
    'error.unsupported': "Your browser doesn't support camera scanning. Please try opening this page in Safari.",
    'error.no-camera': 'No camera was found on your device.',
    'error.license': 'Scanning is temporarily unavailable. Please try again later.',
    'error.unknown': 'We were unable to start the scanner. Please try again.',
    'error.upload': 'We were unable to upload your scan. Please try again.',
    'error.engine-error': 'Scanning is currently unavailable. Please try again later.',
    'upload.loading': 'Uploading…',
    'already_scanned.title': 'Form already scanned',
    'already_scanned.message': 'This form has already been scanned successfully.',
  },
  // Other languages: TODO professional translation
};

export function t(lang: string, key: MessageKey): string {
  return translations[lang]?.[key] ?? translations['en'][key];
}
```

---

## API: Scan Upload (`POST /api/scan/upload`)

**Headers:**
```
Authorization: Bearer {jwt}
Content-Type: application/json
```

**Request:**
```json
{
  "image": "base64-encoded-jpeg-string",
  "ref": "TF-000123",
  "process": "form-scan"
}
```

**Success `200`:**
```json
{ "blob_url": "https://...", "scan_id": "uuid" }
```

**Error responses:**
- `400` — missing required field
- `401` — invalid or missing JWT, or `ref` in body does not match `ref` in JWT payload
- `413` — image exceeds 5MB limit

### Partial failure (upload succeeds, DB write fails)

```typescript
try {
  await scanService.createRecord({ ref, process, outcome: 'success', blob_url, timestamp });
} catch (dbErr) {
  // Log for ops — blob is the canonical audit record, recoverable out-of-band
  server.log.error({ dbErr, ref, blob_url }, 'DB write failed after successful blob upload');
  // Still return 200 to avoid blocking the shopper
}
return reply.send({ blob_url, scan_id: 'unknown' });
```

---

## Blob Service (`blob.service.ts`)

```typescript
import { BlobServiceClient } from '@azure/storage-blob';

// Container per environment — never derived from request data
const CONTAINER = process.env.AZURE_BLOB_CONTAINER ?? 'dev'; // dev | test | prod

export async function uploadImage(base64Image: string, blobName: string): Promise<string> {
  const client = BlobServiceClient.fromConnectionString(
    process.env.AZURE_STORAGE_CONNECTION_STRING!
  );
  const container = client.getContainerClient(CONTAINER);
  // Container must be configured with private access — not public.
  // Images contain personal tax data; ops access is via SAS tokens generated on demand.
  const blockBlob = container.getBlockBlobClient(blobName);
  const buffer = Buffer.from(base64Image, 'base64');
  await blockBlob.upload(buffer, buffer.length, {
    blobHTTPHeaders: { blobContentType: 'image/jpeg' },
  });
  return blockBlob.url;
}
```

---

## Environment Variables

### API (`packages/api/.env`)
```
AZURE_STORAGE_CONNECTION_STRING=UseDevelopmentStorage=true  # Azurite for local dev
AZURE_BLOB_CONTAINER=dev                                    # dev | test | prod
DATABASE_URL=postgresql://user:password@localhost:5432/taxfree
```

### Frontend (`packages/frontend/.env`)
```
PUBLIC_SCANBOT_LICENSE_KEY=    # Empty string = 60-second dev trial mode
PUBLIC_PORTAL_URL=https://portal.planet.com
```

---

## Test Plan

### Unit Tests (Vitest)

**`scanner.test.ts`**
- `getSdk()` throws when called outside browser context (mock `browser = false`)
- `getSdk()` returns the same instance on second call (singleton)
- `checkLicense()` returns `true` when mock `isValid()` returns `true`
- `checkLicense()` returns `false` when mock `isValid()` returns `false`

**`palette.test.ts`**
- `applyPlanetPalette()` sets `sbColorPrimary` to `#000000`
- `applyPlanetPalette()` sets `sbColorOnPrimary` to `#FFFFFF`
- All 16 palette properties are set — no missing keys

**`localization.test.ts`**
- `applyScannerLocalization(config, 'en')` sets correct English strings
- `applyScannerLocalization(config, 'ar')` sets Arabic strings
- Unknown language falls back to English
- All 10 languages have all 8 required string keys — no missing keys

**`messages.test.ts`**
- `t('en', 'success.title')` returns correct English string
- `t('en', 'error.permission')` returns the camera permission error message
- `t('xx', 'success.title')` falls back to English for unknown language
- All 15 message keys defined for English (including `upload.loading`, `already_scanned.*`, `error.engine-error`)

**`FormScanner.test.ts`** (Scanbot fully mocked via `vi.mock`)
- Dispatches `captured` event with base64 string when mock SDK returns valid result
- Dispatches `cancelled` when mock SDK returns `null`
- Dispatches `error` with `{ type: 'license', recoverable: false }` when `checkLicense` returns false
- Dispatches `error` with `{ type: 'engine-error', recoverable: false }` when `getSdk()` throws
- Dispatches `error` with `{ type: 'permission', recoverable: true }` when SDK throws `MediaPermissionError`
- Dispatches `error` with `{ type: 'unsupported', recoverable: false }` when SDK throws `UnsupportedMediaDevicesError`
- Dispatches `error` with `{ type: 'no-camera', recoverable: false }` when SDK throws `MediaNotAvailableError`
- Dispatches `error` with `{ type: 'unknown', recoverable: true }` when `documentImage` is null
- Does not dispatch error when result is null (dispatches cancelled instead)

**`ScanAlreadyScanned.test.ts`**
- Renders `already_scanned.title` in English
- Renders `already_scanned.message` in English
- No retry button is rendered

**`ScanSuccess.test.ts`**
- Renders success title in English
- Portal link has correct href from `portalUrl` prop
- Button is accessible (role, focus-visible)

**`ScanError.test.ts`**
- Renders correct error message for `permission` error type
- Renders retry button when `recoverable` is `true`
- Does not render retry button when `recoverable` is `false`
- Retry button calls `onRetry` when clicked

### Integration Tests (Supertest)

**`scan-upload.integration.test.ts`**
- `POST /api/scan/upload` with valid JWT and base64 image returns `200` with `blob_url`
- `POST /api/scan/upload` with missing `image` field returns `400`
- `POST /api/scan/upload` without `Authorization` header returns `401`
- `POST /api/scan/upload` with invalid JWT returns `401`
- `POST /api/scan/upload` where body `ref` does not match JWT `ref` returns `401`
- `POST /api/scan/upload` with image exceeding 5MB returns `413`
- Successful upload creates a `scans` database record with `outcome: 'success'`
- DB write failure after successful blob upload still returns `200` (error logged, not surfaced)
- Page load with a `ref` that has an existing `success` scan record returns `alreadyScanned: true` — `FormScanner` is not rendered

---

## Duplicate Scan Check (`+page.server.ts`)

Before returning page data, the server load function must query the database to determine whether a successful scan already exists for this form reference. The result is passed to the page as `alreadyScanned`.

```typescript
// In the existing +page.server.ts load function, after JWT validation:
const existingScan = await db.query(
  'SELECT id FROM scans WHERE ref = $1 AND outcome = $2 LIMIT 1',
  [payload.ref, 'success']
);

return {
  token,
  payload,
  language,
  alreadyScanned: existingScan.rows.length > 0,
};
```

If `alreadyScanned` is `true`, the page renders `ScanAlreadyScanned` instead of `FormScanner`. No redirect is used — the block is handled client-side in `+page.svelte`.

## Component: ScanAlreadyScanned (`ScanAlreadyScanned.svelte`)

```svelte
<script lang="ts">
  import { t } from '$lib/i18n/messages';
  export let lang: string;
</script>

<div class="scan-already-scanned">
  <div class="icon" aria-hidden="true">⚠️</div>
  <h1>{t(lang, 'already_scanned.title')}</h1>
  <p>{t(lang, 'already_scanned.message')}</p>
</div>
```

---

## Implementation Notes

- **Dynamic import is mandatory.** `import('scanbot-web-sdk/ui')` inside `onMount` prevents SSR failures. A top-level import will crash SvelteKit's server-side render at startup.
- **WASM files must be self-hosted.** The CDN approach works for prototyping but is not reliable — CORS issues, version drift, and network availability in airports make it unsuitable. Run `pnpm install` once to trigger `postinstall` and copy the files to `static/wasm/`.
- **Use `document-scanner` flavor.** It is significantly smaller than `complete` and includes everything needed: document scanning, image filters. Do not use `complete` unless TIFF generation or MRZ scanning is added in future.
- **No video constraints by default.** 70%+ of traffic is from iPhones which handle 4K well and benefit from higher quality scans. If performance issues are reported on specific low-end Android devices, add `config.videoConstraints = { width: { ideal: 1920 }, height: { ideal: 1080 } }` as a targeted fix.
- **Blob containers must be private.** Form images contain personal tax data. Configure the Azure Blob container with private access (no public blob access). Ops access to individual blobs uses SAS tokens generated on demand — not public URLs. Azurite supports private containers locally via the same connection string.
- **Duplicate scan check is server-side.** The `+page.server.ts` load function queries the database before the page renders. If `alreadyScanned` is true, `ScanAlreadyScanned` is rendered instead of `FormScanner` — the scanner never initialises.
- **Back navigation after success.** `history.replaceState()` is called when `state` transitions to `'success'`. This replaces the current history entry so the browser back button returns the shopper to the page before the scan page (e.g., language selection), not to the scan-ready state. The `ScanAlreadyScanned` component also covers the edge case where the shopper navigates back and forward again after a successful scan.
- **License check is mandatory.** The SDK has no internal expiry check. Always call `getLicenseInfo().isValid()` before launching the scanner.
- **Do not clone image objects.** Extract the base64 string from `documentImage` and dispatch it immediately. Do not store the `result`, `document`, `page`, or `documentImage` objects in Svelte component state — this causes unnecessary memory consumption and can crash the page.
- **null-check `documentImage`.** Auto-crop can occasionally fail to produce a cropped image. Always null-check before calling `.toBase64String()`.
- **RTU UI renders full-screen.** `FormScanner.svelte` has no HTML template — it is purely a lifecycle orchestrator. The RTU UI overlays the entire viewport.
- **Azurite for local dev.** Install globally: `npm install -g azurite` and run `azurite` in a separate terminal. Use connection string `UseDevelopmentStorage=true`.
- **JWT ref validation on upload.** Verify that the `ref` in the request body matches the `ref` in the decoded JWT payload on the API side to prevent spoofing.
- **Mocking Scanbot in Vitest.** Use `vi.mock('$lib/scanbot/scanner')` to avoid browser API dependencies. Test component logic (event dispatching, state transitions, error type mapping) — not the SDK itself.
- **Content Security Policy.** If a CSP header is added in future, it must include `script-src 'wasm-unsafe-eval'` and `worker-src blob: data:` for Scanbot WASM to function. Document this requirement as a TODO in the Fastify server config.
