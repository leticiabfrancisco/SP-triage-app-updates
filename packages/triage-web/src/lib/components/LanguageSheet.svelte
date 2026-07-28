<script lang="ts">
	import { SUPPORTED_LANGUAGES } from '$lib/i18n/languages';
	import { t } from '$lib/i18n/store';
	import { track } from '$lib/analytics/track';
	import { languageSelectedProps } from '$lib/analytics/events';

	export let open: boolean;
	export let currentLang: string;
	export let onSelect: (code: string) => void;
	export let onClose: () => void;

	let dialogEl: HTMLDialogElement;

	$: if (dialogEl) {
		if (open && !dialogEl.open) {
			dialogEl.showModal();
		} else if (!open && dialogEl.open) {
			dialogEl.close();
		}
	}

	function handleBackdropClick(e: MouseEvent) {
		if (e.target === dialogEl) {
			onClose();
		}
	}

	function handleSelect(code: string) {
		track('language_selected', languageSelectedProps(code));
		onSelect(code);
	}

	// Registers the native <dialog> "close" event (fired e.g. on Esc) directly
	// tied to the element's mount lifecycle. Using an action here (instead of
	// onMount + bind:this) ensures the listener reliably attaches under both
	// browser and test-runner rendering — see /memories/repo notes on the
	// onMount-in-tests issue.
	function registerDialogClose(node: HTMLDialogElement) {
		function handleClose() {
			if (open) onClose();
		}

		node.addEventListener('close', handleClose);

		return {
			destroy() {
				node.removeEventListener('close', handleClose);
			}
		};
	}
</script>

<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
<!-- Native <dialog> opened via showModal() already traps focus and is dismissible via Escape,
     so no additional keyboard handler is needed for this backdrop-click-to-close behavior. -->
<dialog
	bind:this={dialogEl}
	use:registerDialogClose
	class="language-sheet"
	aria-label={$t['language.sheet_title']}
	on:click={handleBackdropClick}
>
	<div class="sheet-content" role="document">
		<div class="sheet-header">
			<h2>{$t['language.sheet_title']}</h2>
			<button type="button" class="close-button" aria-label="Close" on:click={onClose}>
				<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
					<path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
				</svg>
			</button>
		</div>
		<ul class="language-list" role="listbox" aria-label={$t['language.sheet_title']}>
			{#each SUPPORTED_LANGUAGES as lang}
				<li role="option" aria-selected={lang.code === currentLang}>
					<button
						class="language-option"
						class:selected={lang.code === currentLang}
						type="button"
						on:click={() => handleSelect(lang.code)}
					>
						<span class="lang-label">{lang.label}</span>
						{#if lang.code === currentLang}
							<svg class="check" width="20" height="16" viewBox="0 0 20 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
								<path d="M2 8.5L7.2 13L18 2" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
							</svg>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
	</div>
</dialog>

<style>
	.language-sheet {
		position: fixed;
		inset: 0;
		margin: 0;
		padding: 0;
		border: none;
		background: transparent;
		width: 100%;
		height: 100%;
		max-width: none;
		max-height: none;
		overflow: visible;
	}

	.language-sheet::backdrop {
		background: rgba(0, 0, 0, 0.35);
	}

	.sheet-content {
		position: fixed;
		bottom: 0;
		left: 50%;
		transform: translateX(-50%);
		background: #fff;
		display: flex;
		flex-direction: column;
		width: 100%;
		max-width: var(--max-content-width);
		max-height: 82dvh;
		min-height: 0;
		border-radius: 22px 22px 0 0;
		overflow: hidden;
	}

	.sheet-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 22px 20px 14px;
	}

	.sheet-header h2 {
		margin: 0;
		font-family: var(--font-family);
		font-size: 20px;
		font-weight: 600;
		line-height: 28px;
		color: var(--color-text);
	}

	.close-button {
		border: none;
		background: transparent;
		line-height: 0;
		cursor: pointer;
		padding: 2px;
		color: #111827;
	}

	.language-list {
		list-style: none;
		padding: 0;
		margin: 0;
		flex: 1;
		overflow-y: auto;
		min-height: 0;
		-webkit-overflow-scrolling: touch;
	}

	.language-option {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		padding: 16px 20px;
		border: none;
		border-top: 1px solid #ececf1;
		background: #fff;
		color: var(--color-text);
		font-family: var(--font-family);
		font-size: 16px;
		font-weight: 400;
		line-height: 24px;
		cursor: pointer;
		text-align: start;
	}

	.language-option:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: -2px;
	}

	.language-option.selected {
		background: #efeffb;
		color: var(--color-action-hover);
		font-weight: 600;
	}

	.check {
		color: var(--color-action-hover);
		flex: 0 0 auto;
	}

	@media (min-width: 768px) {
		.language-sheet {
			width: min(100vw, var(--max-content-width));
		}
	}
</style>
