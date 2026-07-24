<script lang="ts">
  import { t } from '$lib/i18n/messages';

  export let lang: string;
  export let onStart: () => void;
  export let disabled = false;
</script>

<section class="instructions">
  <div class="logo">
    <img src="/planet-icon.svg" alt="Planet" width="56" height="56" />
  </div>
  <ol class="tips">
    <li>{t(lang, 'instructions.tip1')}</li>
    <li>{t(lang, 'instructions.tip2')}</li>
    <li>{t(lang, 'instructions.tip3')}</li>
  </ol>
  <button class="start-btn" on:click={onStart} {disabled}>
    {t(lang, 'instructions.start')}
  </button>
</section>

<style>
  .instructions {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: var(--space-8) var(--space-6) var(--space-8);
    max-width: 420px;
    margin: 0 auto;
  }

  .logo {
    margin-bottom: var(--space-8);
  }

  .logo img {
    border-radius: 14px;
    display: block;
  }

  .tips {
    list-style: none;
    counter-reset: tip;
    padding: 0;
    margin: 0 0 var(--space-8);
    width: 100%;
  }

  .tips li {
    counter-increment: tip;
    display: flex;
    align-items: flex-start;
    gap: var(--space-3);
    padding: var(--space-3) 0;
    border-bottom: 1px solid var(--color-border);
    font-size: var(--font-size-base);
    color: var(--color-text);
    line-height: 1.5;
  }

  .tips li:last-child {
    border-bottom: none;
  }

  .tips li::before {
    content: counter(tip);
    flex-shrink: 0;
    width: 1.5rem;
    height: 1.5rem;
    background: var(--color-primary);
    color: var(--color-surface);
    border-radius: 50%;
    font-size: var(--font-size-xs);
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-top: 0.1rem;
  }

  .start-btn {
    width: 100%;
    padding: var(--space-4) var(--space-8);
    background: var(--color-primary);
    color: var(--color-surface);
    border: none;
    border-radius: var(--radius-md);
    font-size: var(--font-size-base);
    font-weight: 600;
    letter-spacing: 0.01em;
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .start-btn:hover:not(:disabled) {
    background: var(--color-text);
  }

  .start-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
</style>
