# Plan: Tax Free Shopper — Iteration 4b: Kiosk Sleep Mode & Resilience

## Dependencies

Builds directly on Iteration 4a. The following must be in place and passing:

- `packages/frontend/src/lib/kiosk/kioskLanguages.ts`
- `packages/frontend/src/lib/kiosk/kioskConfig.ts`
- `packages/frontend/src/lib/components/KioskDisplay.svelte`
- `packages/frontend/src/routes/kiosk/+page.svelte`
- `packages/frontend/src/routes/kiosk/+page.server.ts`
- `packages/api/src/routes/kiosk/token.ts`

---

## New Files

```
packages/frontend/src/lib/components/
└── KioskSleep.svelte     ← NEW
```

## Modified Files

```
packages/frontend/src/lib/kiosk/kioskConfig.ts        ← add KIOSK_FIXED_QR
packages/frontend/src/routes/kiosk/+page.svelte        ← add sleep, visibility, cache, fixed QR
packages/frontend/src/lib/components/KioskDisplay.svelte ← add paused prop
```

---

## Updated `kioskConfig.ts`

Add `KIOSK_FIXED_QR` to the existing config file:

```typescript
// packages/frontend/src/lib/kiosk/kioskConfig.ts
import {
  PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS,
  PUBLIC_KIOSK_FIXED_QR,
} from '$env/static/public';

export const SUBTITLE_ROTATION_MS = 3000;
export const QR_FADE_MS = 400;
export const SUBTITLE_FADE_MS = 300;
export const OFFLINE_RETRY_MS = 5000;
export const SLEEP_FADE_MS = 800;

export const KIOSK_SLEEP_TIMEOUT_MS =
  parseInt(PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS ?? '600', 10) * 1000;

// FOR TESTING ONLY — set PUBLIC_KIOSK_FIXED_QR=true to disable QR rotation
export const KIOSK_FIXED_QR = PUBLIC_KIOSK_FIXED_QR === 'true';
```

---

## New Component: KioskSleep (`KioskSleep.svelte`)

```svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { KIOSK_PHRASES, type KioskPhrase } from '$lib/kiosk/kioskLanguages';
  import { SUBTITLE_ROTATION_MS, SUBTITLE_FADE_MS } from '$lib/kiosk/kioskConfig';

  export let onWake: () => void;

  let subtitleIndex = 0;
  let subtitleVisible = true;
  $: currentPhrase = KIOSK_PHRASES[subtitleIndex] as KioskPhrase;

  let subtitleTimer: ReturnType<typeof setInterval> | null = null;

  async function rotateSubtitle() {
    subtitleVisible = false;
    await new Promise(r => setTimeout(r, SUBTITLE_FADE_MS));
    subtitleIndex = (subtitleIndex + 1) % KIOSK_PHRASES.length;
    subtitleVisible = true;
  }

  onMount(() => {
    subtitleTimer = setInterval(rotateSubtitle, SUBTITLE_ROTATION_MS);
  });

  onDestroy(() => {
    if (subtitleTimer) clearInterval(subtitleTimer);
  });
</script>

<!-- svelte-ignore a11y-click-events-have-key-events -->
<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  class="sleep-screen"
  on:touchstart|preventDefault={onWake}
  on:mousedown={onWake}
  role="button"
  tabindex="0"
  aria-label="Touch to wake the kiosk"
>
  <div class="sleep-logo" aria-label="Planet">·P</div>

  <div
    class="sleep-subtitle"
    class:visible={subtitleVisible}
    dir={currentPhrase.dir}
    lang={currentPhrase.lang}
  >
    {currentPhrase.touchToStart}
  </div>
</div>

<style>
  .sleep-screen {
    position: fixed;
    inset: 0;
    background: #000000;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-8);
    cursor: pointer;
    user-select: none;
    z-index: 100;
  }

  .sleep-logo {
    font-size: var(--font-size-3xl);
    font-weight: 700;
    font-family: var(--font-family-display);
    color: #ffffff;
    letter-spacing: -0.02em;
  }

  .sleep-subtitle {
    font-size: var(--font-size-xl);
    font-family: var(--font-family-body);
    color: #ffffff;
    text-align: center;
    opacity: 0;
    transition: opacity 300ms ease;
  }

  .sleep-subtitle.visible {
    opacity: 1;
  }
</style>
```

---

## Updated Kiosk Page Shell (`+page.svelte`)

Full replacement of the 4a shell with sleep, visibility change, cache, and fixed QR added:

```svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { browser } from '$app/environment';
  import KioskDisplay from '$lib/components/KioskDisplay.svelte';
  import KioskSleep from '$lib/components/KioskSleep.svelte';
  import {
    KIOSK_FIXED_QR,
    KIOSK_SLEEP_TIMEOUT_MS,
    OFFLINE_RETRY_MS,
    SLEEP_FADE_MS,
  } from '$lib/kiosk/kioskConfig';

  export let data; // { airport, location, kioskId, isKiosk }

  // State
  type KioskState = 'loading' | 'active' | 'sleeping';
  let kioskState: KioskState = 'loading';
  let qrUrl = '';
  let isOnline = true;
  let cachedUrl = '';          // Last valid JWT URL — used on API failure
  let isPaused = false;        // Passed to KioskDisplay to pause countdown when hidden

  // Timers
  let sleepTimer: ReturnType<typeof setTimeout> | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;

  // Fetch a fresh token — cache on success, flag offline on failure
  async function fetchToken(): Promise<string | null> {
    try {
      const params = new URLSearchParams({
        airport: data.airport,
        location: data.location,
        kiosk_id: data.kioskId,
      });
      const res = await fetch(`/api/kiosk/token?${params}`);
      if (!res.ok) {
        isOnline = false;
        return null;
      }
      const json = await res.json();
      isOnline = true;
      cachedUrl = json.url; // Always update cache on success
      return json.url;
    } catch {
      isOnline = false;
      return null;
    }
  }

  // Initial load — fetch token, retry if unavailable
  async function initialise() {
    const url = await fetchToken();
    if (url) {
      qrUrl = url;
      kioskState = 'active';
      resetSleepTimer();
    } else if (cachedUrl) {
      qrUrl = cachedUrl;
      kioskState = 'active';
      resetSleepTimer();
    } else {
      retryTimer = setTimeout(initialise, OFFLINE_RETRY_MS);
    }
  }

  // Called by KioskDisplay on each rotation
  async function handleRotation(): Promise<string> {
    // FOR TESTING ONLY
    if (KIOSK_FIXED_QR) return qrUrl;

    const url = await fetchToken();
    if (url) {
      qrUrl = url;
      return url;
    }
    // Offline — use cache, amber dot shown via isOnline=false
    return cachedUrl || qrUrl;
  }

  // Sleep timer — resets on every touch
  function resetSleepTimer() {
    if (sleepTimer) clearTimeout(sleepTimer);
    sleepTimer = setTimeout(() => {
      kioskState = 'sleeping';
    }, KIOSK_SLEEP_TIMEOUT_MS);
  }

  // Wake from sleep — fetch fresh token, reset everything
  async function handleWake() {
    kioskState = 'active';
    isPaused = false;
    resetSleepTimer();
    const url = await fetchToken();
    if (url) qrUrl = url;
    else if (cachedUrl) qrUrl = cachedUrl;
  }

  // Touch on active screen resets sleep timer only
  function handleActiveTouch() {
    if (kioskState === 'active') resetSleepTimer();
  }

  // Visibility change handler
  function handleVisibilityChange() {
    if (document.visibilityState === 'visible') {
      isPaused = false;
      handleWake();
    } else {
      // Tab hidden — pause countdown to avoid drift
      isPaused = true;
    }
  }

  onMount(() => {
    if (!browser) return;
    initialise();
    document.addEventListener('visibilitychange', handleVisibilityChange);
  });

  onDestroy(() => {
    if (sleepTimer) clearTimeout(sleepTimer);
    if (retryTimer) clearTimeout(retryTimer);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  });
</script>

<!-- Capture touch on the active screen to reset sleep timer -->
<svelte:window
  on:touchstart={handleActiveTouch}
  on:mousedown={handleActiveTouch}
/>

<div class="kiosk-shell">
  {#if kioskState === 'loading'}
    <p class="starting-up">Starting up…</p>

  {:else if kioskState === 'active'}
    <KioskDisplay
      {qrUrl}
      {isOnline}
      {isPaused}
      onRotate={handleRotation}
    />

  {:else if kioskState === 'sleeping'}
    <KioskSleep onWake={handleWake} />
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

## Updated KioskDisplay: Add `isPaused` Prop

Add the `isPaused` prop to `KioskDisplay.svelte` and use it to skip countdown ticks when the tab is hidden:

```typescript
// Add to existing script block
export let isPaused: boolean = false;

// Update countdownTimer interval to skip when paused or hidden
countdownTimer = setInterval(async () => {
  if (isPaused || document.visibilityState === 'hidden') return;
  countdown--;
  if (countdown <= 0) await rotateQr();
}, 1000);
```

This is the only change to `KioskDisplay.svelte` in this iteration.

---

## Environment Variables

### Frontend (`packages/frontend/.env`)
```
PUBLIC_KIOSK_SLEEP_TIMEOUT_SECONDS=600   # 10 minutes
PUBLIC_KIOSK_FIXED_QR=false              # true = fixed QR for testing only
```

---

## Test Plan

### Unit Tests (Vitest)

**`kioskConfig.test.ts`** (extend from 4a)
- `KIOSK_FIXED_QR` is `false` when `PUBLIC_KIOSK_FIXED_QR` is unset
- `KIOSK_FIXED_QR` is `true` when `PUBLIC_KIOSK_FIXED_QR=true`
- `KIOSK_FIXED_QR` is `false` when `PUBLIC_KIOSK_FIXED_QR=false`
- `SLEEP_FADE_MS` is `800`

**`KioskSleep.test.ts`**
- Renders sleep screen with Planet logo text
- `touchToStart` text from first `KIOSK_PHRASES` entry is shown initially
- `onWake` is called on `touchstart`
- `onWake` is called on `mousedown`
- Subtitle index advances after `SUBTITLE_ROTATION_MS` (fake timers)
- `subtitleVisible` toggles during rotation
- Subtitle timer cleared on destroy

**`kiosk/+page.svelte.test.ts`** (use `vi.useFakeTimers()`, mock `fetchToken`)
- Shows "Starting up…" when initial fetch fails and no cache
- Shows `KioskDisplay` when initial fetch succeeds
- `cachedUrl` is populated after successful fetch
- On rotation fetch failure, `handleRotation` returns `cachedUrl`
- Sleep timer fires after `KIOSK_SLEEP_TIMEOUT_MS` — state changes to `sleeping`
- Touch event resets sleep timer (timer does not fire if touch within timeout)
- `handleWake` sets state to `active` and fetches fresh token
- `handleWake` uses `cachedUrl` if fetch fails
- `isPaused` becomes `true` when visibility hidden
- `isPaused` becomes `false` and wake triggered when visibility visible
- `visibilitychange` listener removed on destroy
- Sleep timer cleared on destroy
- Retry timer cleared on destroy
- `KIOSK_FIXED_QR=true` — `handleRotation` returns current `qrUrl` without calling `fetchToken`

### Integration Tests

No new API integration tests in this iteration — all API work was completed in 4a.

---

## Implementation Notes

- **Sleep timer vs QR timer.** The sleep timer lives in `+page.svelte`. The QR countdown lives in `KioskDisplay.svelte`. They are intentionally separate — the QR keeps rotating during sleep (so it's fresh on wake), but the sleep timer is owned by the shell.
- **`isPaused` prop.** This is the cleanest way to pause the countdown in `KioskDisplay` from the parent without lifting all timer state up. The countdown skips its tick when `isPaused` is true, preventing drift when the tab is hidden.
- **Wake fetches a fresh token before updating `qrUrl`.** This means the QR displayed after wake is always valid, not the potentially-expired cached one. If the fetch fails, the cached URL is used as a fallback.
- **`KioskSleep` uses `position: fixed; inset: 0; z-index: 100`** so it overlays `KioskDisplay` cleanly without unmounting the display component. This means the QR rotation continues in the background during sleep and is ready immediately on wake.
- **`on:touchstart|preventDefault`** on the sleep screen prevents the default scroll/zoom behaviour on touch devices, ensuring the wake action fires cleanly.
- **`KIOSK_FIXED_QR` comment.** Every branch that checks this flag should have a `// FOR TESTING ONLY` comment so it's clearly not a production path.
- **No SvelteKit transitions used for sleep fade.** CSS `opacity` + `transition` on the sleep screen (via z-index overlay) is simpler and more reliable than SvelteKit's `transition:` directive for a full-screen overlay. The 800ms sleep fade is handled by the CSS transition on `.sleep-screen` entering/leaving the DOM — or by toggling an `active` class if smooth fade-in is needed. In the simplest implementation, the conditional `{#if kioskState === 'sleeping'}` is sufficient.
- **Testing the shell.** Mock `fetchToken` with `vi.fn()` returning controlled values. Use `vi.useFakeTimers()` for sleep timer and retry timer. Test state transitions (loading → active → sleeping → active) as discrete assertions rather than trying to test animation timing.
