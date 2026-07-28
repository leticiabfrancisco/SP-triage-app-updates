<script lang="ts">
	import { DEPARTURE_LOCATIONS, type DepartureLocation } from '$lib/trip/locations';
	import { createEventDispatcher } from 'svelte';

	export let label: string;
	export let emptyMessage: string;
	export let countryCode: string | null;
	export let value: string;
	export let id: string = 'location-select';
	export let locations: DepartureLocation[] = DEPARTURE_LOCATIONS;
	export let required = false;
	export let variant: 'default' | 'purchase' = 'default';

	const dispatch = createEventDispatcher<{ change: { value: string } }>();
	let dialogEl: HTMLDialogElement;
	let search = '';

	$: options = locations
		.filter((loc) => loc.countryCode === countryCode)
		.map((loc) => ({ code: loc.code, name: loc.name }));
	$: selectedOption = options.find((option) => option.code === value);
	$: filteredOptions = options.filter((option) =>
		option.name.toLowerCase().includes(search.trim().toLowerCase())
	);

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
</script>

<div class="location-select">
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
			disabled={options.length === 0}
			aria-haspopup="dialog"
			aria-expanded={dialogEl?.open ?? false}
		>
			<span class="trigger-value">{selectedOption?.name ?? (options.length === 0 ? emptyMessage : label)}</span>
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
					<button type="button" class="close-button" aria-label="Close" on:click={closeSheet}>✕</button>
				</div>

				<div class="search-wrap">
					<input class="search-input" type="text" bind:value={search} placeholder="Search" />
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
								<span>{option.name}</span>
								{#if option.code === value}
									<span class="selected-mark" aria-hidden="true">✓</span>
								{/if}
							</button>
						</li>
					{/each}
				</ul>
			</div>
		</dialog>
		{#if options.length === 0}
			<p id="{id}-empty" class="empty-message">{emptyMessage}</p>
		{/if}
	{:else if options.length === 0}
		<select {id} disabled aria-describedby="{id}-empty">
			<option value="">{emptyMessage}</option>
		</select>
		<p id="{id}-empty" class="empty-message">{emptyMessage}</p>
	{:else}
		<select {id} bind:value on:change>
			<option value="" disabled>{label}</option>
			{#each options as option (option.code)}
				<option value={option.code}>{option.name}</option>
			{/each}
		</select>
	{/if}
</div>

<style>
	.location-select {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}

	label {
		font-family: var(--font-family);
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
		color: #585c63;
	}

	.required {
		color: #f87171;
		margin-left: 2px;
	}

	select {
		min-height: 56px;
		padding: 0 48px 0 24px;
		font-family: var(--font-family);
		font-size: 16px;
		font-weight: 500;
		line-height: 24px;
		color: var(--color-text);
		background: #fff;
		border: 1px solid #d2d6dd;
		border-radius: 14px;
		appearance: none;
		-webkit-appearance: none;
		background-image: url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M6 9.5L12 15.5L18 9.5' stroke='%236450C7' stroke-width='2.25' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 18px center;
		background-size: 20px 20px;
	}

	select:disabled {
		color: var(--color-text-secondary);
		background-color: #f8f9fb;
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

	.select-trigger:disabled {
		color: var(--color-text-secondary);
		background: #f8f9fb;
		cursor: not-allowed;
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
		font-size: 32px;
		line-height: 1;
		cursor: pointer;
		padding: 0 2px;
	}

	.search-wrap {
		padding: 0 20px 14px;
	}

	.search-input {
		width: 100%;
		min-height: 56px;
		padding: 0 16px;
		font-family: var(--font-family);
		font-size: 16px;
		border: 1px solid var(--color-border);
		border-radius: 16px;
	}

	.option-list {
		list-style: none;
		margin: 0;
		padding: 0;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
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
		font-size: 24px;
		line-height: 1;
	}

	.empty-message {
		font-family: var(--font-family);
		font-size: 12px;
		color: var(--color-text-secondary);
		margin: 0;
	}
</style>
