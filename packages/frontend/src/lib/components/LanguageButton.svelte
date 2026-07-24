<script lang="ts">
  import type { Language } from '$lib/i18n/languages';

  export let language: Language;
  export let onSelect: (lang: Language) => void;
</script>

<button
  lang={language.code}
  dir={language.dir}
  aria-label={language.label}
  on:click={() => onSelect(language)}
>
  {language.label}
</button>

<style>
  button {
    background-color: var(--color-surface);
    color: var(--color-text);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    padding: var(--space-4);
    font-family: var(--font-family);
    font-size: var(--font-size-base);
    width: 100%;
    cursor: pointer;
    text-align: start;
    transition: background-color 0.15s, border-color 0.15s;
  }

  button:hover {
    background-color: var(--color-text);
    color: var(--color-surface);
    border-color: var(--color-text);
  }

  button:focus-visible {
    outline: 2px solid var(--color-text);
    outline-offset: 2px;
  }
</style>
