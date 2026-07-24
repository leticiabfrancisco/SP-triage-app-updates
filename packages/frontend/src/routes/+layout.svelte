<script lang="ts">
  import '../app.css';
  import CookieConsent from '$lib/components/CookieConsent.svelte';
  import GdprFooter from '$lib/components/GdprFooter.svelte';

  export let data: { token: string | null; isKiosk: boolean };
</script>

{#if !data.isKiosk}
  <CookieConsent />
{/if}
<div class="layout">
  <div class="layout__content">
    <slot />
  </div>
  {#if !data.isKiosk}
    <GdprFooter />
  {/if}
</div>

<style>
  .layout {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
  }

  .layout__content {
    flex: 1;
  }
</style>

