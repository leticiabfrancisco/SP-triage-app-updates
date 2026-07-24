<script lang="ts">
  import { LANGUAGES } from '$lib/i18n/languages';
  import type { Language } from '$lib/i18n/languages';
  import LanguageButton from './LanguageButton.svelte';

  export let onSelect: (lang: Language) => void;

  let showMore = false;

  const initialLanguages = LANGUAGES.filter(l => l.initial);
  const moreLanguages    = LANGUAGES.filter(l => !l.initial);
</script>

<div class="grid">
  {#each initialLanguages as language (language.code)}
    <LanguageButton {language} {onSelect} />
  {/each}
</div>

<div class="show-more">
  <button
    class="toggle"
    aria-expanded={showMore}
    on:click={() => (showMore = !showMore)}
  >
    {showMore ? 'Show fewer languages' : 'Show more languages'}
    <span class="chevron" aria-hidden="true">{showMore ? '▲' : '▼'}</span>
  </button>

  {#if showMore}
    <div class="grid grid--more">
      {#each moreLanguages as language (language.code)}
        <LanguageButton {language} {onSelect} />
      {/each}
    </div>
  {/if}
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: var(--space-3);
  }

  @media (min-width: 480px) {
    .grid {
      grid-template-columns: repeat(4, 1fr);
    }
  }

  .show-more {
    margin-top: var(--space-4);
  }

  .toggle {
    background: none;
    border: none;
    color: var(--color-text);
    font-family: var(--font-family);
    font-size: var(--font-size-sm, 0.875rem);
    cursor: pointer;
    padding: var(--space-2) 0;
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .toggle:focus-visible {
    outline: 2px solid var(--color-text);
    outline-offset: 2px;
  }

  .chevron {
    font-size: var(--font-size-xs);
  }

  .grid--more {
    margin-top: var(--space-3);
  }

  /* RTL overrides */
  :global([dir="rtl"]) .grid {
    direction: rtl;
  }

  :global([dir="rtl"]) .toggle {
    flex-direction: row-reverse;
  }
</style>
