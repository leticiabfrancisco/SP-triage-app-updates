<script lang="ts">
	import type { PageData } from './$types';
	import TripDetailsScreen from '$lib/components/TripDetailsScreen.svelte';
	import Header from '$lib/components/Header.svelte';
	import { t } from '$lib/i18n/store';

	export let data: PageData;
</script>

<svelte:head>
	<title>{$t['tripDetails.heading']}</title>
</svelte:head>

<Header
	showBack={true}
	backLabel={$t['tripDetails.back']}
	backHref={`/form-scan/${data.countryCode}/country-of-purchase`}
/>

<main>
	<TripDetailsScreen
		countryCode={data.countryCode}
		locations={data.departureLocations}
		serverDetectedCountry={data.serverDetectedCountry}
	/>
</main>
