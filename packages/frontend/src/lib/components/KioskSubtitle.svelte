<script lang="ts">
  import { onDestroy } from 'svelte';
  import { KIOSK_LANGUAGES } from '$lib/kiosk/kioskLanguages.js';

  let index = 0;
  let fading = false;

  const interval = setInterval(() => {
    fading = true;
    setTimeout(() => {
      index = (index + 1) % KIOSK_LANGUAGES.length;
      fading = false;
    }, 300);
  }, 3000);

  onDestroy(() => {
    clearInterval(interval);
  });

  $: entry = KIOSK_LANGUAGES[index];
</script>

<p dir={entry.dir} class="subtitle" class:fading>{entry.text}</p>

<style>
  .subtitle {
    opacity: 1;
    transition: opacity 300ms ease;
    font-size: 1.25rem;
    text-align: center;
  }

  .subtitle.fading {
    opacity: 0;
  }
</style>
