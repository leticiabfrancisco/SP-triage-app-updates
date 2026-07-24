<script lang="ts">
  import { onDestroy } from 'svelte';
  import { INDICATOR_REVEAL_MS } from '$lib/kiosk/kioskConfig.js';

  export let isOnline: boolean;
  export let mode: 'permanent' | 'touch';

  let revealed = false;
  let revealTimer: ReturnType<typeof setTimeout> | null = null;

  function handleTouch() {
    if (mode !== 'touch') return;
    revealed = true;
    if (revealTimer) clearTimeout(revealTimer);
    revealTimer = setTimeout(() => { revealed = false; }, INDICATOR_REVEAL_MS);
  }

  onDestroy(() => {
    if (revealTimer) clearTimeout(revealTimer);
  });
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div
  class="indicator-wrapper"
  on:touchstart={handleTouch}
  on:mousedown={handleTouch}
>
  <span
    class="connectivity-dot"
    class:touch-hidden={mode === 'touch' && !revealed}
    style="background: {isOnline ? '#22c55e' : '#f59e0b'};"
  ></span>
</div>

<style>
  .indicator-wrapper {
    /* Minimum 44×44 px touch target around the 12×12 dot */
    min-width: 44px;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
  }

  .connectivity-dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    transition: opacity 200ms ease;
    opacity: 1;
  }

  .connectivity-dot.touch-hidden {
    opacity: 0;
  }
</style>
