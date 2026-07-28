<script lang="ts">
	import { EU_27_CODES } from '$lib/countries/eu27';
	import { countryNames } from '$lib/countries/names';
	import { createEventDispatcher } from 'svelte';

	export let label: string;
	export let value: string;
	export let id: string = 'country-select';
	export let required = false;
	export let showFlags = false;
	export let variant: 'default' | 'purchase' = 'default';

	const dispatch = createEventDispatcher<{ change: { value: string } }>();
	let dialogEl: HTMLDialogElement;
	let search = '';

	function flagFromCode(code: string): string {
		return code
			.toUpperCase()
			.replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
	}

	function openSheet(): void {
		if (!dialogEl?.open) dialogEl?.showModal();
	}

	function closeSheet(): void {
		if (dialogEl?.open) dialogEl.close();
		search = '';
	}

	function selectOption(code: string): void {
		value = code;
		dispatch('change', { value: code });
		closeSheet();
	}

	function handleBackdropClick(event: MouseEvent): void {
		if (event.target === dialogEl) closeSheet();
	}

	$: options = Array.from(EU_27_CODES)
		.map((code) => {
			const name = countryNames.en[code];
			return {
				code,
				name,
				label: showFlags ? `${flagFromCode(code)}  ${name}` : name
			};
		})
		.sort((a, b) => a.name.localeCompare(b.name));
	$: selectedOption = options.find((option) => option.code === value);
	$: filteredOptions = options.filter((option) =>
		option.name.toLowerCase().includes(search.trim().toLowerCase())
	);
</script>

<div class="country-select" class:country-select--purchase={variant === 'purchase'}>
	<label for={id}>
		{label}
		{#if required}
			<span class="required" aria-hidden="true">*</span>
		{/if}
	</label>

	{#if variant === 'purchase'}
		<button
			type="button"
			id={id}
			class="select-trigger"
			on:click={openSheet}
			aria-haspopup="dialog"
			aria-expanded={dialogEl?.open ?? false}
		>
			<span class="trigger-value">{selectedOption?.label ?? label}</span>
			<svg class="trigger-chevron" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
				<path d="M6 9.5L12 15.5L18 9.5" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/>
			</svg>
		</button>

		<dialog
			bind:this={dialogEl}
			class="purchase-sheet"
			aria-label={label}
			on:click={handleBackdropClick}
		>
			<div class="sheet-content" role="document">
				<div class="sheet-header">
					<h2>{label}</h2>
					<button type="button" class="close-button" aria-label="Close" on:click={closeSheet}>
						<svg width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
							<path d="M6 6L18 18M18 6L6 18" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
						</svg>
					</button>
				</div>

				<div class="search-wrap">
					<div class="search-input-wrap">
						<svg class="search-icon" width="22" height="22" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
							<circle cx="11" cy="11" r="7" stroke="currentColor" stroke-width="2.5"/>
							<path d="M20 20L16.6 16.6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
						</svg>
						<input class="search-input" type="text" bind:value={search} placeholder="Search" />
					</div>
				</div>

				<ul class="option-list" role="listbox" aria-label={label}>
					{#each filteredOptions as option (option.code)}
						<li>
							<button
								type="button"
								class="option"
								class:selected={option.code === value}
								on:click={() => selectOption(option.code)}
							>
								<span>{option.label}</span>
								{#if option.code === value}
									<svg class="selected-mark" aria-hidden="true" width="20" height="16" viewBox="0 0 20 16" fill="none" xmlns="http://www.w3.org/2000/svg">
										<path d="M2 8.5L7.2 13L18 2" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
									</svg>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			</div>
		</dialog>
	{:else}
		<select {id} bind:value on:change>
			{#each options as option (option.code)}
				<option value={option.code}>{option.label}</option>
			{/each}
		</select>
	{/if}
</div>

<style>
	.country-select {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}

	label {
		font-family: var(--font-family);
		font-size: 14px;
		font-weight: 500;
		color: var(--color-text);
	}

	.required {
		color: #f87171;
		margin-left: 2px;
	}

	select {
		min-height: 44px;
		padding: 8px 12px;
		font-family: var(--font-family);
		font-size: 16px;
		color: var(--color-text);
		background: var(--color-bg);
		border: 1px solid var(--color-border);
		border-radius: 8px;
	}

	.country-select--purchase {
		gap: 10px;
	}

	.country-select--purchase label {
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
		color: #585c63;
	}

	.select-trigger {
		min-height: 56px;
		width: 100%;
		padding: 0 16px;
		text-align: left;
		font-family: var(--font-family);
		font-size: 16px;
		font-weight: 500;
		line-height: 20px;
		color: var(--color-text);
		background: #fff;
		border: 1px solid #d2d6dd;
		border-radius: 16px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		cursor: pointer;
		column-gap: 10px;
	}

	.trigger-value {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 16px;
		line-height: 24px;
		font-weight: 500;
	}

	.trigger-chevron {
		flex: 0 0 auto;
		display: block;
		width: 20px;
		height: 20px;
		color: #6450c7;
		transition: transform 0.2s ease;
		pointer-events: none;
	}

	.select-trigger[aria-expanded='true'] .trigger-chevron {
		transform: rotate(180deg);
	}

	.purchase-sheet {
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

	.purchase-sheet::backdrop {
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
	}

	.close-button {
		border: none;
		background: transparent;
		line-height: 0;
		cursor: pointer;
		padding: 2px;
		color: #111827;
	}

	.search-wrap {
		padding: 0 20px 14px;
	}

	.search-input-wrap {
		min-height: 56px;
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 0 14px;
		border: 1px solid var(--color-border);
		border-radius: 16px;
		background: #fff;
	}

	.search-icon {
		flex: 0 0 auto;
		color: var(--color-action-hover);
	}

	.search-input {
		width: 100%;
		min-height: 54px;
		padding: 0;
		font-family: var(--font-family);
		font-size: 16px;
		border: none;
		outline: none;
		background: transparent;
	}

	.option-list {
		list-style: none;
		margin: 0;
		padding: 0;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		-webkit-overflow-scrolling: touch;
	}

	.option {
		width: 100%;
		border: none;
		border-top: 1px solid #ececf1;
		background: #fff;
		padding: 16px 20px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-family: var(--font-family);
		font-size: 16px;
		line-height: 24px;
		text-align: left;
		cursor: pointer;
	}

	.option.selected {
		background: #efeffb;
		color: var(--color-action-hover);
		font-weight: 600;
	}

	.selected-mark {
		color: var(--color-action-hover);
		flex: 0 0 auto;
	}

	@media (min-width: 768px) {
		.purchase-sheet {
			width: min(100vw, var(--max-content-width));
		}
	}
</style>
