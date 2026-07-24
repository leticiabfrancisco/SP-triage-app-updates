<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { generateQrWithLogo } from '$lib/utils/generateQrWithLogo.js';
  import KioskQrCode from './KioskQrCode.svelte';
  import { QR_ROTATION_SECONDS, QR_FADE_MS } from '$lib/kiosk/kioskConfig.js';

  export let qrUrl: string;
  export let isOnline: boolean;
  export let isPaused: boolean;
  export let onRotate: () => Promise<string>;

  let countdown = QR_ROTATION_SECONDS;
  let fading = false;
  let qrDataUrl: string | null = null;
  let countdownInterval: ReturnType<typeof setInterval> | null = null;

  $: if (qrUrl) {
    generateQrWithLogo(qrUrl)
      .then((url: string) => { qrDataUrl = url; })
      .catch(() => { /* QR generation unavailable (e.g. test environment) */ });
  }

  onMount(() => {
    countdownInterval = setInterval(async () => {
      if (isPaused || document.visibilityState === 'hidden') return;
      countdown -= 1;
      if (countdown <= 0) {
        fading = true;
        await new Promise((r) => setTimeout(r, QR_FADE_MS));
        const next = await onRotate();
        qrUrl = next;
        countdown = QR_ROTATION_SECONDS;
        fading = false;
      }
    }, 1000);
  });

  onDestroy(() => {
    if (countdownInterval) clearInterval(countdownInterval);
  });
</script>

<KioskQrCode src={qrDataUrl} {fading} />
<p class="countdown">{countdown} Seconds</p>

<style>
  .countdown {
    font-size: var(--font-size-sm);
    font-family: var(--font-family);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-text);
    opacity: 0.6;
    margin-top: var(--space-2);
  }
</style>
