<script lang="ts">
  import type { PageData } from './$types';
  import { env } from '$env/dynamic/public';
  import FormScanner from '$lib/components/FormScanner.svelte';
  import ScanInstructions from '$lib/components/ScanInstructions.svelte';
  import ScanSuccess from '$lib/components/ScanSuccess.svelte';
  import ScanAlreadyScanned from '$lib/components/ScanAlreadyScanned.svelte';
  import ScanError from '$lib/components/ScanError.svelte';
  import KioskNextSteps from '$lib/components/KioskNextSteps.svelte';
  import { t } from '$lib/i18n/messages';

  export let data: PageData;
  // Suppress SvelteKit internal prop warning
  export const params: Record<string, string> = {};

  type State = 'instructions' | 'scanning' | 'uploading' | 'success' | 'error';
  let state: State = 'instructions';
  let scanKey = 0;
  let capturedImage = '';
  let errorType = '';
  let errorRecoverable = false;

  const PUBLIC_PORTAL_URL = env.PUBLIC_PORTAL_URL ?? 'https://portal.planet.com';

  function buildPortalUrl(airport: unknown, kioskId: unknown): string {
    const params = new URLSearchParams({
      utm_source: 'kiosk',
      utm_medium: 'qr',
      utm_campaign: 'airport',
      utm_content: `${String(airport)}-${String(kioskId)}`,
    });
    return `${PUBLIC_PORTAL_URL}?${params.toString()}`;
  }

  async function doUpload() {
    state = 'uploading';
    try {
      const res = await fetch('/api/scan/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${data.token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: data.payload.ref, image: capturedImage, process: 'form-scan' }),
      });
      if (res.ok) {
        state = 'success';
        history.replaceState(null, '', window.location.href);
      } else {
        errorType = 'upload';
        errorRecoverable = true;
        state = 'error';
      }
    } catch {
      errorType = 'upload';
      errorRecoverable = true;
      state = 'error';
    }
  }

  async function handleCapture(imageData: string) {
    capturedImage = imageData;
    await doUpload();
  }

  function handleError(detail: { type: string; recoverable: boolean }) {
    errorType = detail.type;
    errorRecoverable = detail.recoverable;
    state = 'error';
  }

  function handleCancelled() {
    capturedImage = '';
    state = 'instructions';
  }

  function handleStart() {
    if (state !== 'instructions') return;
    scanKey++;
    state = 'scanning';
  }

  function handleRetry() {
    if (errorType === 'upload') {
      doUpload();
    } else {
      capturedImage = '';
      errorType = '';
      errorRecoverable = false;
      scanKey++;
      state = 'scanning';
    }
  }
</script>

<main>
  {#if data.payload.process === 'form-scan'}
    {#if data.alreadyScanned}
      <ScanAlreadyScanned lang={data.language.code} />
    {:else if state === 'instructions'}
      <ScanInstructions lang={data.language.code} onStart={handleStart} disabled={state !== 'instructions'} />
    {:else if state === 'scanning'}
      {#key scanKey}
        <FormScanner lang={data.language.code} onCaptured={handleCapture} onError={handleError} onCancelled={handleCancelled} />
      {/key}
    {:else if state === 'uploading'}
      <div
        aria-busy="true"
        style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.7);z-index:100"
      >
        <p style="color:#fff;font-size:1.25rem">{t(data.language.code, 'upload.loading')}</p>
      </div>
    {:else if state === 'success'}
      <ScanSuccess lang={data.language.code} portalUrl={PUBLIC_PORTAL_URL} />
    {:else if state === 'error'}
      <ScanError lang={data.language.code} errorType={errorType} recoverable={errorRecoverable} onRetry={handleRetry} />
    {/if}
  {:else if data.payload.process === 'kiosk-verification'}
    <KioskNextSteps
      lang={data.language.code}
      portalUrl={buildPortalUrl(data.payload.airport, data.payload.kiosk_id)}
    />
  {:else}
    <p>{data.language.label} — {data.process}</p>
  {/if}
</main>

