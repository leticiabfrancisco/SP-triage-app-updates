<script lang="ts">
  import { t } from '$lib/i18n/messages';

  export let lang: string;
  export let portalUrl: string;
</script>

<section class="next-steps">
  <div class="logo">
    <img src="/favicon.svg" alt="Planet" width="56" height="56" />
  </div>
  <svg
    class="checkmark"
    xmlns="http://www.w3.org/2000/svg"
    width="56"
    height="56"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" />
    <polyline points="8 12 11 15 16 9" />
  </svg>
  <h1>{t(lang, 'kiosk.success.heading')}</h1>
  <p>{t(lang, 'kiosk.success.body')}</p>
  <a href={portalUrl} class="cta" aria-label={t(lang, 'kiosk.success.cta')}>
    {t(lang, 'kiosk.success.cta')}
  </a>
</section>

<style>
  .next-steps {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: var(--space-8) var(--space-6) var(--space-8);
    max-width: 420px;
    margin: 0 auto;
    background: var(--color-background);
  }

  .logo {
    margin-bottom: var(--space-6);
  }

  .logo img {
    border-radius: 14px;
    display: block;
  }

  .checkmark {
    color: var(--color-primary);
    margin-bottom: var(--space-6);
  }

  h1 {
    font-family: var(--font-family);
    font-size: var(--font-size-3xl);
    color: var(--color-text);
    margin: 0 0 var(--space-4);
  }

  p {
    font-family: var(--font-family);
    font-size: var(--font-size-base);
    color: var(--color-text);
    line-height: 1.5;
    margin: 0 0 var(--space-8);
  }

  .cta {
    display: block;
    width: 100%;
    box-sizing: border-box;
    padding: var(--space-4) var(--space-8);
    background: var(--color-primary);
    color: var(--color-surface);
    border: none;
    border-radius: var(--radius-md);
    font-family: var(--font-family);
    font-size: var(--font-size-base);
    font-weight: 600;
    text-decoration: none;
    cursor: pointer;
    transition: background 0.15s ease;
  }

  .cta:hover {
    background: var(--color-text);
  }

  .cta:focus-visible {
    outline: 2px solid var(--color-text);
    outline-offset: 2px;
  }
</style>
