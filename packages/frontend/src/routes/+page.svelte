<script lang="ts">
  import { goto } from '$app/navigation';
  import LanguageGrid from '$lib/components/LanguageGrid.svelte';
  import type { Language } from '$lib/i18n/languages';
  import type { PageData } from './$types';

  export let data: PageData;

  function selectLanguage(lang: Language): void {
    document.documentElement.dir = lang.dir;
    goto(`/${lang.code}/${data.process}?t=${data.token}`);
  }
</script>

<main class="page">
  <header class="page-header">
    <img class="logo" src="/planet-logo.svg" alt="Planet" width="180"/>
  </header>

  <section class="card">
    <h1 class="heading">Get your Tax Free form</h1>
    <p class="subheading">Quick and easy refunds for international shoppers</p>

    <div class="lang-section">
      <div class="lang-label">
        <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#18181B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="2" y1="12" x2="22" y2="12"/>
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
        </svg>
        Select your language
      </div>
      <LanguageGrid onSelect={selectLanguage} />
    </div>
  </section>

  <footer class="page-footer">
    <img class="logo" src="/planet-icon.svg" alt="Planet" width="40" height="40" />
  </footer>
</main>

<style>
  .page {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    background-color: var(--color-background);
    padding: var(--space-4);
    gap: var(--space-6);
  }

  .page-header,
  .page-footer {
    width: 100%;
    max-width: 480px;
    text-align: center;
    padding: var(--space-2) 0;
  }

  .logo {
    display: block;
    margin: 0 auto;
  }

  .card {
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: var(--space-8);
    max-width: 480px;
    width: 100%;
  }

  .heading {
    font-family: var(--font-family);
    font-size: var(--font-size-2xl);
    font-weight: 700;
    color: var(--color-text);
    margin: 0 0 var(--space-2);
  }

  .subheading {
    font-family: var(--font-family);
    font-size: var(--font-size-base);
    color: var(--color-text);
    margin: 0 0 var(--space-6);
  }

  .lang-label {
    font-family: var(--font-family);
    font-size: var(--font-size-base);
    color: var(--color-text);
    font-weight: 600;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
  }
</style>
