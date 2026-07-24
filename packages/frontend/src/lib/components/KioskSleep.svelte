<script lang="ts">
  import { onDestroy } from 'svelte';
  import { KIOSK_LANGUAGES } from '$lib/kiosk/kioskLanguages.js';
  import { SUBTITLE_ROTATION_MS, SUBTITLE_FADE_MS } from '$lib/kiosk/kioskConfig.js';

  export let onWake: () => void;

  let subtitleIndex = 0;
  let subtitleVisible = true;

  const interval = setInterval(async () => {
    subtitleVisible = false;
    await new Promise((r) => setTimeout(r, SUBTITLE_FADE_MS));
    subtitleIndex = (subtitleIndex + 1) % KIOSK_LANGUAGES.length;
    subtitleVisible = true;
  }, SUBTITLE_ROTATION_MS);

  onDestroy(() => clearInterval(interval));
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  class="sleep-screen"
  style="background:#000000"
  on:touchstart|preventDefault={onWake}
  on:mousedown={onWake}
>
  <img src="/planet-logo.svg" alt="Planet" class="planet-logo" />
  <p
    class="subtitle"
    dir={KIOSK_LANGUAGES[subtitleIndex].dir}
    class:visible={subtitleVisible}
    class:hidden={!subtitleVisible}
  >
    {KIOSK_LANGUAGES[subtitleIndex].touchToStart}
  </p>
</div>

<style>
  .sleep-screen {
    position: fixed;
    inset: 0;
    z-index: 100;
    background: #000000;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2rem;
  }

  .planet-logo {
    height: 80px;
    filter: brightness(0) invert(1);
  }

  .subtitle {
    color: #ffffff;
    font-size: 1.5rem;
    font-family: var(--font-family);
    text-align: center;
    transition: opacity var(--subtitle-fade, 300ms) ease;
    opacity: 1;
  }

  .subtitle.hidden {
    opacity: 0;
  }

  .subtitle.visible {
    opacity: 1;
  }
</style>
