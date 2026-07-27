<script lang="ts">
	import { goto } from '$app/navigation';
	import { t } from '$lib/i18n/store';
	import { track } from '$lib/analytics/track';
	import { welcomeViewedProps } from '$lib/analytics/events';

	export let countryCode: string;
	export let onLanguageClick: (() => void) | undefined = undefined;

	track('welcome_viewed', welcomeViewedProps(countryCode));

	function handleStart() {
		goto(`/form-scan/${countryCode}/country-of-purchase`);
	}
</script>

<div class="welcome-root">
	<section class="benefits" aria-labelledby="welcome-heading">
		<div class="title-group">
			<h1 id="welcome-heading">{$t['welcome.heading']}</h1>
			<p class="subtitle">{$t['welcome.subtitle']}</p>
		</div>

		<ul class="steps" role="list">
			<li>
				<div class="icon-container" aria-hidden="true">
					<!-- Figma: location_on icon -->
					<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
						<path d="M12 2C8.13 2 5 5.13 5 9C5 14.25 12 22 12 22C12 22 19 14.25 19 9C19 5.13 15.87 2 12 2ZM12 11.5C10.62 11.5 9.5 10.38 9.5 9C9.5 7.62 10.62 6.5 12 6.5C13.38 6.5 14.5 7.62 14.5 9C14.5 10.38 13.38 11.5 12 11.5Z" fill="currentColor"/>
					</svg>
				</div>
				<div class="step-description">
					<span class="step-title">{$t['welcome.step1']}</span>
					<span class="step-subtitle">{$t['welcome.step1_desc']}</span>
				</div>
			</li>
			<li>
				<div class="icon-container" aria-hidden="true">
					<!-- Figma: flight_takeoff icon -->
					<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
						<path d="M2.5 19H21.5V21H2.5V19ZM22.07 9.64C21.86 8.84 21.03 8.36 20.23 8.58L14.92 10L8.35 3.54L6.69 4.01L10.34 11.15L5.27 12.58L3.55 11.16L2.3 11.52L4.18 14.98L5.66 15.97L21.5 11.45C22.31 11.23 22.28 10.44 22.07 9.64Z" fill="currentColor"/>
					</svg>
				</div>
				<div class="step-description">
					<span class="step-title">{$t['welcome.step2']}</span>
					<span class="step-subtitle">{$t['welcome.step2_desc']}</span>
				</div>
			</li>
			<li>
				<div class="icon-container" aria-hidden="true">
					<!-- Figma: info icon -->
					<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
						<path d="M12 2C6.48 2 2 6.48 2 12C2 17.52 6.48 22 12 22C17.52 22 22 17.52 22 12C22 6.48 17.52 2 12 2ZM13 17H11V11H13V17ZM13 9H11V7H13V9Z" fill="currentColor"/>
					</svg>
				</div>
				<div class="step-description">
					<span class="step-title">{$t['welcome.step3']}</span>
					<span class="step-subtitle">{$t['welcome.step3_desc']}</span>
				</div>
			</li>
		</ul>
	</section>

	<div class="cta-area">
		{#if typeof onLanguageClick === 'function'}
			<button class="btn btn-secondary" type="button" on:click={onLanguageClick}>
				{$t['language.select']}
			</button>
		{/if}
		<a
			class="btn btn-primary"
			href={`/form-scan/${countryCode}/country-of-purchase`}
			on:click|preventDefault={handleStart}
		>
			{$t['welcome.cta']}
		</a>
	</div>
</div>

<style>
	/* Figma: root container — flex-col, gap 32px, pb 40px */
	.welcome-root {
		display: flex;
		flex-direction: column;
		gap: 32px;
		padding-bottom: 40px;
		min-height: calc(100dvh - 60px);
	}

	/* Figma: Benefits — flex-col, gap 40px, px 32px, flex 1 */
	.benefits {
		display: flex;
		flex-direction: column;
		gap: 40px;
		padding: 0 32px;
		flex: 1;
	}

	/* Figma: Title — flex-col, gap 9px */
	.title-group {
		display: flex;
		flex-direction: column;
		gap: 9px;
		padding-top: 32px;
	}

	/* Figma: Heading — TT Commons DemiBold 20px/24px, #000000 */
	h1 {
		font-family: var(--font-family);
		font-size: 20px;
		font-weight: 600;
		line-height: 24px;
		color: var(--color-text);
		margin: 0;
	}

	/* Figma: Subtitle — TT Commons Regular 14px/16px, #5F5F5F */
	.subtitle {
		font-family: var(--font-family);
		font-size: 14px;
		font-weight: 400;
		line-height: 16px;
		color: var(--color-text-secondary);
		margin: 0;
	}

	/* Figma: Content — flex-col, gap 32px */
	.steps {
		list-style: none;
		display: flex;
		flex-direction: column;
		gap: 32px;
		padding: 0;
		margin: 0;
	}

	/* Figma: Step row — flex, gap 16px, items-center */
	.steps li {
		display: flex;
		align-items: center;
		gap: 16px;
	}

	/* Figma: Icon container — 56×56, bg #ABBBFA, rounded 8px, flex center */
	.icon-container {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 56px;
		height: 56px;
		min-width: 56px;
		border-radius: 8px;
		background: var(--color-accent);
		color: var(--color-text);
	}

	/* Figma: Description — flex-col, gap 4px, flex 1 */
	.step-description {
		display: flex;
		flex-direction: column;
		gap: 4px;
		flex: 1;
		min-width: 0;
	}

	/* Figma: Step title — SH1: DemiBold 16px/20px, #000000 */
	.step-title {
		font-family: var(--font-family);
		font-size: 16px;
		font-weight: 600;
		line-height: 20px;
		color: var(--color-text);
	}

	/* Figma: Step subtitle — B3: Regular 14px/16px, #5F5F5F */
	.step-subtitle {
		font-family: var(--font-family);
		font-size: 14px;
		font-weight: 400;
		line-height: 16px;
		color: var(--color-text-secondary);
	}

	/* Figma: CTA area — px 32px, flex-col, w-[296px] */
	.cta-area {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 0 32px;
	}

	/* Figma: Button base — h 40px, rounded 24px, px 16 py 10, font 16px/20px */
	.btn {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 48px;
		min-height: 48px;
		padding: 10px 16px;
		border-radius: 24px;
		font-family: var(--font-family);
		font-size: 16px;
		font-weight: 400;
		line-height: 20px;
		cursor: pointer;
		box-shadow: var(--shadow-default);
		white-space: nowrap;
		text-decoration: none;
	}

	/* Figma: Primary CTA — bg black, text white */
	.btn-primary {
		background: var(--color-action);
		color: var(--color-on-action);
		border: none;
	}

	.btn-primary:hover,
	.btn-secondary:hover {
		background: var(--color-action-hover);
		color: var(--color-on-action);
		border-color: var(--color-action-hover);
	}

	.btn-primary:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	/* Figma: Secondary — bg white, border 1px solid black, text black */
	.btn-secondary {
		background: var(--color-bg);
		color: var(--color-text);
		border: 1px solid var(--color-text);
	}

	.btn-secondary:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}
</style>
