<script lang="ts">
  import { t } from '$lib/i18n/messages';

  export let lang: string;
  export let portalUrl: string;
</script>

<div role="main" style="padding:2rem;text-align:center">
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="48"
    height="48"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    aria-hidden="true"
  >
    <polyline points="20 6 9 17 4 12" />
  </svg>
  <h1>{t(lang, 'success.title')}</h1>
  <p>{t(lang, 'success.next_steps')}</p>
  <a href={portalUrl} aria-label={t(lang, 'success.cta')} style="display:inline-block;min-width:44px;min-height:44px;margin-top:1rem;padding:0.75rem 1.5rem">
    {t(lang, 'success.cta')}
  </a>
</div>
