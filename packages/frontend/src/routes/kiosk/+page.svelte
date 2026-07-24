<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import KioskDisplay from '$lib/components/KioskDisplay.svelte';
  import KioskSubtitle from '$lib/components/KioskSubtitle.svelte';
  import KioskSleep from '$lib/components/KioskSleep.svelte';
  import ConnectivityIndicator from '$lib/components/ConnectivityIndicator.svelte';
  import './kiosk.css';
  import { KIOSK_SLEEP_TIMEOUT_MS, KIOSK_FIXED_QR, INDICATOR_MODE, OFFLINE_RETRY_MS } from '$lib/kiosk/kioskConfig.js';

  export let data: { config: { airport: string; location: string; kiosk_id: string } };

  let kioskState: 'loading' | 'active' | 'sleeping' = 'loading';
  let qrUrl = '', cachedUrl = '', isOnline = true, isPaused = false;
  let sleepTimer: ReturnType<typeof setTimeout> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let fetchInFlight: Promise<string | null> | null = null;

  function fetchToken(): Promise<string | null> {
    if (fetchInFlight) return fetchInFlight;
    fetchInFlight = (async () => {
      const { airport, location, kiosk_id } = data.config;
      try {
        const res = await fetch(`/api/kiosk/token?airport=${encodeURIComponent(airport)}&location=${encodeURIComponent(location)}&kiosk_id=${encodeURIComponent(kiosk_id)}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { url } = await res.json() as { url: string; expiresIn: number };
        if (!isOnline) console.log(JSON.stringify({ event: 'connectivity_change', isOnline: true }));
        isOnline = true;
        console.log(JSON.stringify({ event: 'token_fetched', online: true }));
        return url;
      } catch {
        if (isOnline) console.log(JSON.stringify({ event: 'connectivity_change', isOnline: false }));
        isOnline = false;
        console.log(JSON.stringify({ event: 'token_fetch_failed', usingCache: cachedUrl !== '' }));
        return null;
      }
    })().finally(() => { fetchInFlight = null; });
    return fetchInFlight;
  }

  async function initialise() {
    const url = await fetchToken();
    if (url) { cachedUrl = url; qrUrl = url; kioskState = 'active'; resetSleepTimer(); }
    else if (cachedUrl) { qrUrl = cachedUrl; kioskState = 'active'; resetSleepTimer(); }
    else { retryTimer = setTimeout(() => initialise(), OFFLINE_RETRY_MS); }
  }

  async function handleRotation(): Promise<string> {
    // FOR TESTING ONLY: bypass token fetch when KIOSK_FIXED_QR is set
    if (KIOSK_FIXED_QR) return qrUrl;
    const url = await fetchToken();
    if (url) { cachedUrl = url; return url; }
    return cachedUrl || qrUrl;
  }

  function resetSleepTimer() {
    if (KIOSK_SLEEP_TIMEOUT_MS === 0) return; // sleep disabled
    if (sleepTimer) clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => {
      kioskState = 'sleeping'; isPaused = true; sleepTimer = null;
      console.log(JSON.stringify({ event: 'sleep' }));
    }, KIOSK_SLEEP_TIMEOUT_MS);
  }

  async function handleWake(source: 'touch' | 'visibility' = 'touch') {
    kioskState = 'active'; isPaused = false; resetSleepTimer();
    console.log(JSON.stringify({ event: 'wake', source }));
    const url = await fetchToken();
    if (url) { cachedUrl = url; qrUrl = url; } else if (cachedUrl) { qrUrl = cachedUrl; }
  }

  function handleActiveTouch() { if (kioskState === 'active') resetSleepTimer(); }

  function handleVisibilityChange() {
    if (document.visibilityState === 'hidden') { isPaused = true; }
    else { isPaused = false; handleWake('visibility'); }
  }

  onMount(() => { document.addEventListener('visibilitychange', handleVisibilityChange); initialise(); });
  onDestroy(() => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    if (sleepTimer) clearTimeout(sleepTimer);
    if (retryTimer) clearTimeout(retryTimer);
  });
</script>

<svelte:window on:touchstart={handleActiveTouch} on:mousedown={handleActiveTouch} />

<div class="kiosk-page">
  <header class="kiosk-header">
    <img src="/planet-logo.svg" alt="Planet" class="kiosk-logo" />
    <ConnectivityIndicator {isOnline} mode={INDICATOR_MODE} />
  </header>
  <main class="kiosk-main">
    <div class="kiosk-center">
      {#if kioskState === 'loading'}
        <p class="kiosk-starting-up">Starting up…</p>
      {:else if kioskState === 'active'}
        <h1 class="kiosk-tax-free-heading">Tax Free Shopping</h1>
        <KioskDisplay {qrUrl} {isOnline} {isPaused} onRotate={handleRotation} />
        <div class="kiosk-subtitle-wrapper"><KioskSubtitle /></div>
      {:else if kioskState === 'sleeping'}
        <KioskSleep onWake={handleWake} />
      {/if}
    </div>
  </main>
</div>
