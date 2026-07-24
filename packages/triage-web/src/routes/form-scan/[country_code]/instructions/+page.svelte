<script lang="ts">
	import type { PageData } from './$types';
	import InstructionsScreen from '$lib/components/InstructionsScreen.svelte';
	import Header from '$lib/components/Header.svelte';
	import { t } from '$lib/i18n/store';

	export let data: PageData;
</script>

<svelte:head>
	<title>{$t['instructions.pageTitle']}</title>
</svelte:head>

<Header
	showBack={true}
	backLabel={$t['instructions.back']}
	backHref={`/form-scan/${data.countryCode}/trip-details`}
/>

<main>
	<InstructionsScreen
		customsApprovalSteps={data.customsApprovalSteps}
		routingOutcomeContent={data.routingOutcomeContent}
		outcome={data.outcome}
		countryCode={data.countryCode}
		countryOfPurchase={data.countryOfPurchase}
		departureCountry={data.departureCountry}
	/>
</main>
