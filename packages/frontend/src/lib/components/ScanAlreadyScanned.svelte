<script lang="ts">
  import { t } from '$lib/i18n/messages';

  export let lang: string;
</script>

<div role="main" style="padding:2rem;text-align:center">
  <h1>{t(lang, 'already_scanned.title')}</h1>
  <p>{t(lang, 'already_scanned.message')}</p>
</div>
