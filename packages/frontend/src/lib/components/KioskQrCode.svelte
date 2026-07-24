<script lang="ts">
  export let src: string | null = null;
  export let fading: boolean = false;
</script>

{#if src}
  <img
    {src}
    alt="QR code — scan to start your tax refund"
    class="qr-image"
    class:fading
    style="width: min(60vh, 60vw);"
  />
{/if}

<style>
  .qr-image {
    display: block;
    opacity: 1;
    transition: opacity 400ms ease;
  }

  .qr-image.fading {
    opacity: 0;
  }
</style>
