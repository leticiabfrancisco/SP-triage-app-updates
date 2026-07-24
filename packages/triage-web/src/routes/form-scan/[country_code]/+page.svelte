<script lang="ts">
	import type { PageData } from './$types';
	import WelcomeScreen from '$lib/components/WelcomeScreen.svelte';
	import ErrorScreen from '$lib/components/ErrorScreen.svelte';
	import Header from '$lib/components/Header.svelte';
	import LanguageSheet from '$lib/components/LanguageSheet.svelte';
	import { currentLang, setLanguage, t } from '$lib/i18n/store';

	export let data: PageData;

	let sheetOpen = false;

	function handleLanguageClick() {
		sheetOpen = true;
	}

	function handleLanguageSelect(code: string) {
		setLanguage(code);
		sheetOpen = false;
	}

	function handleSheetClose() {
		sheetOpen = false;
	}
</script>

<svelte:head>
	<title>{data.valid ? $t['welcome.heading'] : $t['error.invalid_link.title']}</title>
</svelte:head>

<Header />

<main>
	{#if data.valid}
		<WelcomeScreen countryCode={data.countryCode} onLanguageClick={handleLanguageClick} />
	{:else}
		<ErrorScreen />
	{/if}
</main>

<LanguageSheet
	open={sheetOpen}
	currentLang={$currentLang}
	onSelect={handleLanguageSelect}
	onClose={handleSheetClose}
/>

<div aria-live="polite" class="sr-only" id="lang-announcement"></div>

<style>
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border-width: 0;
	}
</style>
