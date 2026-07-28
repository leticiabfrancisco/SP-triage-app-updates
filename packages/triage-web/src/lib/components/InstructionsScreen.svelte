<script lang="ts">
	import { t, currentLang } from '$lib/i18n/store';
	import { localizeContent } from '$lib/content/localizeContent';
	import type { CustomsApprovalStep } from '$lib/content/customsApprovalSteps.server';
	import type { RoutingOutcomeContent } from '$lib/content/routingOutcomeContent.server';
	import { track } from '$lib/analytics/track';
	import { instructionsViewedProps, routingOutcomeReachedProps } from '$lib/analytics/events';
	import { resetFlowState } from '$lib/stores/flowStore';
	import { goto } from '$app/navigation';
	import NumberedStep from './NumberedStep.svelte';
	import StepMedia from './StepMedia.svelte';
	import StartAgainNotice from './StartAgainNotice.svelte';

	export let customsApprovalSteps: CustomsApprovalStep[];
	export let routingOutcomeContent: RoutingOutcomeContent;
	export let outcome: 'digital-customs' | 'send-to-planet' = 'send-to-planet';
	export let countryCode: string;
	export let countryOfPurchase: string | null = null;
	export let departureCountry: string | null = null;

	const MANUAL_STAMP_COUNTRY_CODES = new Set([
		'es',
		'at',
		'be',
		'bg',
		'hr',
		'cy',
		'cz',
		'de',
		'gr',
		'hu',
		'ie',
		'lt',
		'lu',
		'mt',
		'nl',
		'pl',
		'ro',
		'sk',
		'si',
		'se'
	]);

	$: normalizedCountryOfPurchase = countryOfPurchase?.toLowerCase() ?? null;
	$: normalizedDepartureCountry = departureCountry?.toLowerCase() ?? null;
	$: showOutcomeNote =
		outcome === 'digital-customs' &&
		normalizedCountryOfPurchase !== null &&
		normalizedCountryOfPurchase === normalizedDepartureCountry &&
		normalizedDepartureCountry !== null &&
		MANUAL_STAMP_COUNTRY_CODES.has(normalizedDepartureCountry);
	$: shopperPortalCtaLabel =
		outcome === 'digital-customs' ? $t['instructions.shopperPortal.digitalCustomsLabel'] : $t['instructions.shopperPortal.linkLabel'];

	track('instructions_viewed', instructionsViewedProps());
	track('routing_outcome_reached', routingOutcomeReachedProps(outcome));

	function startAgain() {
		resetFlowState();
		goto(`/form-scan/${countryCode}/country-of-purchase`);
	}
</script>

<div class="instructions">
	<div class="content">
		<h1>{$t['instructions.title']}</h1>

		{#each customsApprovalSteps as step, i (i)}
			<NumberedStep number={i + 1}>
				<h2>{@html localizeContent(step.heading, $currentLang)}</h2>
				<p>{@html localizeContent(step.description, $currentLang)}</p>
				<StepMedia
					animationPath={step.animationPath}
					imageSrc={step.imageSrc}
					referenceImageSrc={step.referenceImageSrc}
					referenceImageLabel={step.referenceImageLabel}
				/>
			</NumberedStep>
		{/each}

		<NumberedStep number={customsApprovalSteps.length + 1}>
			<h2>{@html localizeContent(routingOutcomeContent.heading, $currentLang)}</h2>
			{#if showOutcomeNote}
				<div class="outcome-note" role="note" aria-label="Outcome note">
					<svg
						class="outcome-note-icon"
						width="16"
						height="16"
						viewBox="0 0 16 16"
						fill="none"
						xmlns="http://www.w3.org/2000/svg"
						aria-hidden="true"
					>
						<path
							d="M7.99967 1.33301C4.31967 1.33301 1.33301 4.31967 1.33301 7.99967C1.33301 11.6797 4.31967 14.6663 7.99967 14.6663C11.6797 14.6663 14.6663 11.6797 14.6663 7.99967C14.6663 4.31967 11.6797 1.33301 7.99967 1.33301ZM8.66634 11.333H7.33301V7.33301H8.66634V11.333ZM8.66634 5.99967H7.33301V4.66634H8.66634V5.99967Z"
							fill="#60B4FF"
						/>
					</svg>
					<p class="outcome-note-text">{$t['instructions.outcomeNote']}</p>
				</div>
			{/if}
			<StepMedia animationPath={routingOutcomeContent.animationPath} imageSrc={routingOutcomeContent.imageSrc} />
			{#if routingOutcomeContent.shopperPortalUrl}
				<a
					class="shopper-portal-link"
					href={routingOutcomeContent.shopperPortalUrl}
					target="_blank"
					rel="noopener noreferrer"
				>
					{shopperPortalCtaLabel}
				</a>
			{/if}
		</NumberedStep>

		<hr class="divider" />

		<StartAgainNotice
			message={$t['instructions.startAgain.message']}
			actionLabel={$t['instructions.startAgain.action']}
			on:action={startAgain}
		/>
	</div>
</div>

<style>
	.instructions {
		display: flex;
		flex-direction: column;
		gap: 32px;
		padding-bottom: 40px;
		min-height: calc(100dvh - 60px);
	}

	.content {
		display: flex;
		flex-direction: column;
		gap: 40px;
		padding: 36px 32px 0;
		flex: 1;
	}

	h1 {
		font-family: var(--font-family);
		font-weight: 600;
		font-size: 20px;
		line-height: 24px;
		color: var(--color-text);
		margin: 0;
		margin-bottom: -24px;
	}

	h2 {
		font-family: var(--font-family);
		font-weight: 600;
		font-size: 16px;
		line-height: 20px;
		color: var(--color-text);
		margin: 0;
	}

	p {
		font-family: var(--font-family);
		font-size: 14px;
		line-height: 16px;
		color: var(--color-text-secondary);
		margin: 0;
	}

	.outcome-note {
		display: flex;
		gap: 12px;
		align-items: center;
		margin-top: 8px;
		padding: 14px 16px;
		border-radius: 16px;
		border: 1px solid #8ac5ff;
		background: #dff0ff;
		width: calc(100% + 32px);
		margin-left: -32px;
	}

	.outcome-note-icon {
		display: block;
		flex: 0 0 auto;
	}

	.outcome-note-text {
		margin: 0;
		font-family: var(--font-family);
		font-size: 16px;
		line-height: 24px;
		font-weight: 400;
		color: #111827;
	}

	/* Figma: Shopper portal EU - Handoff (keKc1ANEdJPjyeAZI0B7oS, node 18587:13609/13938) —
	   "Add refund details" renders as a pill-shaped primary CTA button, not a plain text link. */
	.shopper-portal-link {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		align-self: stretch;
		min-height: 48px;
		padding: 0 16px;
		border-radius: 24px;
		border: 1px solid var(--color-text);
		background: var(--color-bg);
		color: var(--color-text);
		box-shadow: var(--shadow-default);
		font-family: var(--font-family);
		font-size: 16px;
		font-weight: 400;
		line-height: 20px;
		text-decoration: none;
		cursor: pointer;
		width: calc(100% + 32px);
		margin-left: -32px;
	}

	.shopper-portal-link:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: 2px;
	}

	.shopper-portal-link:hover {
		background: var(--color-action-hover);
		color: var(--color-on-action);
		border-color: var(--color-action-hover);
	}

	:global(.instructions .reference-image-trigger) {
		width: calc(100% + 32px);
		margin-left: -32px;
	}

	.divider {
		border: none;
		border-top: 1px solid var(--color-divider);
	}

	@media (min-width: 768px) {
		.content {
			max-width: var(--desktop-content-max-width);
			margin: 0 auto;
			padding: 36px 0 0;
		}
	}
</style>


