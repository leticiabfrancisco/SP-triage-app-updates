<script>
	import '../app.css';
	import { currentLang, direction } from '$lib/i18n/store';
	import { initAnalytics } from '$lib/analytics/posthogClient';

	initAnalytics();

	$: if (typeof document !== 'undefined') {
		document.documentElement.lang = $currentLang;
		document.documentElement.dir = $direction;
	}
</script>

<slot />
