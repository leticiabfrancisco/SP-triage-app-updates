<script lang="ts">
  import { t } from '$lib/i18n/messages';
  import type { MessageKey } from '$lib/i18n/messages';

  export let lang: string;
  export let errorType: string;
  export let recoverable: boolean;
  export let onRetry: (() => void) | undefined = undefined;

  $: messageKey = `error.${errorType}` as MessageKey;
  $: message = translations[lang]?.[messageKey] ?? translations['en']?.[messageKey]
    ?? t(lang, 'error.unknown');

  import { translations } from '$lib/i18n/messages';
</script>

<div role="main" style="padding:2rem;text-align:center">
  <h1>{t(lang, 'error.title')}</h1>
  <p>{message}</p>
  {#if recoverable && onRetry}
    <button
      on:click={onRetry}
      style="min-width:44px;min-height:44px;margin-top:1rem;padding:0.75rem 1.5rem"
    >
      {t(lang, 'error.retry')}
    </button>
  {/if}
</div>
