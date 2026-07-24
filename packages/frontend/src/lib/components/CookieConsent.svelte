<script lang="ts">
  import { onMount } from 'svelte';

  const CONSENT_KEY = 'planet_cookie_consent';

  // Only initialize on client-side to avoid hydration mismatch
  let visible = false;

  onMount(() => {
    visible = !localStorage.getItem(CONSENT_KEY);
  });

  function accept(): void {
    localStorage.setItem(CONSENT_KEY, 'accepted');
    visible = false;
  }

  function decline(): void {
    localStorage.setItem(CONSENT_KEY, 'declined');
    visible = false;
  }
</script>

{#if visible}
  <div class="consent-banner" role="dialog" aria-label="Cookie consent" aria-modal="true">
    <p class="consent-text">
      We use cookies to improve your experience. Do you accept?
    </p>
    <div class="consent-actions">
      <button class="consent-btn consent-btn--accept" on:click={accept}>Accept</button>
      <button class="consent-btn consent-btn--decline" on:click={decline}>Decline</button>
    </div>
  </div>
{/if}

<style>
  .consent-banner {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background-color: var(--color-surface);
    border-top: 1px solid var(--color-border);
    padding: var(--space-4) var(--space-6);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-4);
    z-index: 100;
  }

  .consent-text {
    font-family: var(--font-family);
    font-size: var(--font-size-sm);
    color: var(--color-text);
    margin: 0;
    flex: 1;
  }

  .consent-actions {
    display: flex;
    gap: var(--space-2);
    flex-shrink: 0;
  }

  .consent-btn {
    font-family: var(--font-family);
    font-size: var(--font-size-sm);
    font-weight: 600;
    padding: var(--space-2) var(--space-4);
    border-radius: var(--radius-md);
    border: 2px solid var(--color-text);
    cursor: pointer;
    transition: background-color 150ms ease;
  }

  .consent-btn:focus-visible {
    outline: 3px solid var(--color-text);
    outline-offset: 2px;
  }

  .consent-btn--accept {
    background-color: var(--color-text);
    color: var(--color-surface);
  }

  .consent-btn--decline {
    background-color: var(--color-surface);
    color: var(--color-text);
  }
</style>
