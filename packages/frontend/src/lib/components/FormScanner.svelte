<script lang="ts">
  import { onMount } from 'svelte';
  import { getSdk } from '$lib/scanbot/scanner';
  import { applyPlanetPalette } from '$lib/scanbot/palette';
  import { applyScannerLocalization } from '$lib/scanbot/localization';

  export let lang: string;
  export let onCaptured: (base64: string) => void = () => {};
  export let onError: (detail: { type: string; recoverable: boolean }) => void = () => {};
  export let onCancelled: () => void = () => {};

  function notifyError(type: string, recoverable: boolean) {
    onError({ type, recoverable });
  }

  function mapSdkError(err: unknown): { type: string; recoverable: boolean } {
    const name = (err as Error)?.name ?? '';
    if (name === 'MediaPermissionError') return { type: 'permission', recoverable: true };
    if (name === 'UnsupportedMediaDevicesError') return { type: 'unsupported', recoverable: false };
    if (name === 'MediaNotAvailableError') return { type: 'no-camera', recoverable: false };
    if (name === 'LicenseError') return { type: 'license', recoverable: false };
    return { type: 'unknown', recoverable: true };
  }

  onMount(async () => {
    // onMount only runs in the browser (never during SSR) — no browser guard needed

    // Step 1: Load engine
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let sdk: any;
    try {
      sdk = await getSdk();
    } catch {
      notifyError('engine-error', false);
      return;
    }

    // Step 2: Build RTU UI config — fall back to POJO when SDK class unavailable (e.g. tests)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let config: any;
    try {
      config = new (sdk as any).UI.Config.DocumentScanningFlow();
    } catch {
      config = { outputSettings: {}, palette: {}, localization: {} };
    }
    config.outputSettings.pagesScanLimit = 1;
    applyPlanetPalette(config);
    applyScannerLocalization(config, lang);

    // Step 3: Launch RTU UI scanner — blocks until done or cancelled
    let result: unknown;
    try {
      result = await sdk.UI.createDocumentScanner(config);
    } catch (err) {
      console.error('[FormScanner] createDocumentScanner threw:', (err as Error)?.name, (err as Error)?.message, err);
      const mapped = mapSdkError(err);
      notifyError(mapped.type, mapped.recoverable);
      return;
    }

    // Step 4: Handle result
    if (!result) {
      onCancelled();
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const page = (result as any)?.document?.pages?.[0] ?? null;
    if (!page) {
      notifyError('unknown', true);
      return;
    }

    const image = await page.loadDocumentImage();
    if (!image) {
      notifyError('unknown', true);
      return;
    }

    const jpegBytes = await image.toJpeg(80);
    if (!jpegBytes?.length) {
      notifyError('unknown', true);
      return;
    }

    // Chunked btoa — avoids call-stack overflow for large scan images
    const CHUNK = 8192;
    let binary = '';
    for (let i = 0; i < jpegBytes.length; i += CHUNK) {
      binary += String.fromCharCode(...jpegBytes.subarray(i, i + CHUNK));
    }
    const base64 = btoa(binary);

    onCaptured(base64);
  });
</script>
