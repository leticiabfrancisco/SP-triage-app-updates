<script lang="ts">
	import type { PageData } from './$types';
	import CountryOfPurchaseScreen from '$lib/components/CountryOfPurchaseScreen.svelte';
	import Header from '$lib/components/Header.svelte';
	import { t } from '$lib/i18n/store';

	export let data: PageData;
</script>

<svelte:head>
	<title>{$t['countryOfPurchase.heading']}</title>
</svelte:head>

<Header />

<main>
	<CountryOfPurchaseScreen countryCode={data.countryCode} />
</main>
