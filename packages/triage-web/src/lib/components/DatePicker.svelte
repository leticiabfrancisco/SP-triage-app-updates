<script lang="ts">
	import { createEventDispatcher } from 'svelte';

	export let label: string;
	export let value: string;
	export let id: string = 'date-picker';
	export let required = false;

	const dispatch = createEventDispatcher<{ change: { value: string }; input: { value: string } }>();

	const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
	const monthNames = [
		'January',
		'February',
		'March',
		'April',
		'May',
		'June',
		'July',
		'August',
		'September',
		'October',
		'November',
		'December'
	];
	const shortMonthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
	const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

	let dialogEl: HTMLDialogElement;
	let draftDate = '';
	let viewDate = new Date();

	function pad2(n: number): string {
		return String(n).padStart(2, '0');
	}

	function toIsoDate(date: Date): string {
		return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
	}

	function parseIsoDate(iso: string): Date | null {
		const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
		if (!match) return null;
		const year = Number(match[1]);
		const monthIndex = Number(match[2]) - 1;
		const day = Number(match[3]);
		const parsed = new Date(year, monthIndex, day);
		if (
			parsed.getFullYear() !== year ||
			parsed.getMonth() !== monthIndex ||
			parsed.getDate() !== day
		) {
			return null;
		}
		return parsed;
	}

	function startOfMonth(date: Date): Date {
		return new Date(date.getFullYear(), date.getMonth(), 1);
	}

	function monthKey(date: Date): number {
		return date.getFullYear() * 12 + date.getMonth();
	}

	function clampToRange(date: Date): Date {
		if (date < today) return new Date(today);
		if (date > maxDate) return new Date(maxDate);
		return date;
	}

	function formatDisplayDate(iso: string): string {
		const parsed = parseIsoDate(iso);
		if (!parsed) return '';
		return `${pad2(parsed.getDate())}/${pad2(parsed.getMonth() + 1)}/${parsed.getFullYear()}`;
	}

	function formatReadableDate(iso: string): string {
		const parsed = parseIsoDate(iso);
		if (!parsed) return '';
		return `${weekdayNames[parsed.getDay()]}, ${shortMonthNames[parsed.getMonth()]} ${parsed.getDate()}`;
	}

	function openPicker(): void {
		const selected = parseIsoDate(value) ?? today;
		const clamped = clampToRange(selected);
		draftDate = toIsoDate(clamped);
		viewDate = startOfMonth(clamped);
		if (!dialogEl?.open) dialogEl?.showModal();
	}

	function closePicker(): void {
		if (dialogEl?.open) dialogEl.close();
	}

	function goPrevMonth(): void {
		if (!canGoPrev) return;
		viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1);
	}

	function goNextMonth(): void {
		if (!canGoNext) return;
		viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1);
	}

	function selectDate(day: number): void {
		draftDate = toIsoDate(new Date(viewDate.getFullYear(), viewDate.getMonth(), day));
	}

	function confirmDate(): void {
		value = draftDate;
		dispatch('input', { value: draftDate });
		dispatch('change', { value: draftDate });
		closePicker();
	}

	function handleBackdropClick(event: MouseEvent): void {
		if (event.target === dialogEl) closePicker();
	}

	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const maxDate = new Date(today);
	maxDate.setMonth(maxDate.getMonth() + 12);
	maxDate.setHours(0, 0, 0, 0);

	const min = toIsoDate(today);
	const max = toIsoDate(maxDate);

	$: activeDate = parseIsoDate(draftDate) ?? today;
	$: currentMonthStart = startOfMonth(viewDate);
	$: leadingEmptyDays = currentMonthStart.getDay();
	$: daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
	$: dayCells = Array.from({ length: daysInMonth }, (_, i) => i + 1);
	$: canGoPrev = monthKey(currentMonthStart) > monthKey(startOfMonth(today));
	$: canGoNext = monthKey(currentMonthStart) < monthKey(startOfMonth(maxDate));
</script>

<div class="date-picker">
	<label for={id}>
		{label}
		{#if required}
			<span class="required" aria-hidden="true">*</span>
		{/if}
	</label>
	<button
		type="button"
		id={id}
		class="date-trigger"
		on:click={openPicker}
		aria-haspopup="dialog"
		aria-expanded={dialogEl?.open ?? false}
	>
		<span class="trigger-value">{value ? formatDisplayDate(value) : 'DD/MM/YYYY'}</span>
		<svg class="calendar-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
			<rect x="4" y="6" width="16" height="14" rx="2" stroke="currentColor" stroke-width="2"/>
			<path d="M8 4V8M16 4V8M4 10H20M8 13H8.01M12 13H12.01M16 13H16.01M8 17H8.01M12 17H12.01M16 17H16.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
		</svg>
	</button>

	<dialog bind:this={dialogEl} class="calendar-dialog" aria-label="Select date" on:click={handleBackdropClick}>
		<div class="dialog-content" role="document">
			<div class="dialog-header">
				<div class="dialog-head-label">SELECT DATE</div>
				<div class="dialog-readable">{formatReadableDate(draftDate)}</div>
				<div class="dialog-year">{activeDate.getFullYear()}</div>
			</div>

			<div class="month-nav">
				<button type="button" class="icon-btn" on:click={goPrevMonth} disabled={!canGoPrev} aria-label="Previous month">
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M15 18L9 12L15 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
				</button>
				<div class="month-title">{monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}</div>
				<button type="button" class="icon-btn" on:click={goNextMonth} disabled={!canGoNext} aria-label="Next month">
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9 18L15 12L9 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
				</button>
			</div>

			<div class="weekdays">
				{#each weekdays as weekday}
					<span>{weekday}</span>
				{/each}
			</div>

			<div class="days-grid">
				{#each Array.from({ length: leadingEmptyDays }) as _}
					<span class="empty" aria-hidden="true"></span>
				{/each}
				{#each dayCells as day}
					{@const candidate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day)}
					{@const iso = toIsoDate(candidate)}
					{@const isDisabled = iso < min || iso > max}
					<button type="button" class="day-btn" class:selected={iso === draftDate} disabled={isDisabled} on:click={() => selectDate(day)}>{day}</button>
				{/each}
			</div>

			<div class="dialog-actions">
				<button type="button" class="action-btn" on:click={closePicker}>Cancel</button>
				<button type="button" class="action-btn" on:click={confirmDate}>OK</button>
			</div>
		</div>
	</dialog>
</div>

<style>
	.date-picker {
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

	.date-trigger {
		cursor: pointer;
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		min-height: 56px;
		padding: 0 52px 0 24px;
		font-family: var(--font-family);
		font-size: 16px;
		font-weight: 500;
		line-height: 24px;
		color: var(--color-text);
		background: #fff;
		border: 1px solid #d2d6dd;
		border-radius: 14px;
		box-sizing: border-box;
		text-align: left;
		position: relative;
	}

	.trigger-value {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.calendar-icon {
		position: absolute;
		right: 18px;
		top: 50%;
		transform: translateY(-50%);
		pointer-events: none;
		color: #6450c7;
	}

	.calendar-dialog {
		width: min(296px, calc(100vw - 32px));
		max-width: 296px;
		border: none;
		border-radius: 28px;
		padding: 0;
		margin: auto;
		overflow: hidden;
		box-shadow: 0 12px 26px rgba(0, 0, 0, 0.22);
	}

	.calendar-dialog::backdrop {
		background: rgba(0, 0, 0, 0.5);
	}

	.dialog-content {
		background: #fff;
		display: flex;
		flex-direction: column;
	}

	.dialog-header {
		background: #fff;
		padding: 14px 18px 10px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.dialog-head-label {
		font-size: 11px;
		font-weight: 500;
		line-height: 16px;
		letter-spacing: 0.04em;
		color: #49454f;
	}

	.dialog-year {
		font-size: 14px;
		font-weight: 500;
		line-height: 20px;
		color: #6750a4;
	}

	.dialog-readable {
		font-size: 26px;
		font-weight: 400;
		line-height: 32px;
		color: #1d1b20;
	}

	.month-nav {
		display: grid;
		grid-template-columns: 40px 1fr 40px;
		align-items: center;
		padding: 8px 10px 6px;
	}

	.month-title {
		text-align: center;
		font-size: 14px;
		font-weight: 500;
		line-height: 20px;
		color: #1d1b20;
	}

	.icon-btn {
		border: none;
		width: 40px;
		height: 40px;
		border-radius: 999px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		color: #6450c7;
		cursor: pointer;
	}

	.icon-btn:disabled {
		color: #b0b4be;
		cursor: not-allowed;
	}

	.weekdays,
	.days-grid {
		display: grid;
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: 4px;
	}

	.weekdays {
		padding: 0 10px;
		margin-bottom: 2px;
	}

	.weekdays span {
		height: 32px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 12px;
		font-weight: 500;
		line-height: 16px;
		color: #49454f;
	}

	.days-grid {
		padding: 0 10px;
	}

	.empty {
		height: 40px;
	}

	.day-btn {
		height: 40px;
		width: 40px;
		justify-self: center;
		border: none;
		border-radius: 999px;
		background: transparent;
		font-size: 14px;
		font-weight: 500;
		line-height: 20px;
		color: #1d1b20;
		cursor: pointer;
	}

	.day-btn:disabled {
		color: #d1d5db;
		cursor: not-allowed;
	}

	.day-btn.selected {
		background: #6750a4;
		color: #fff;
	}

	.dialog-actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
		padding: 8px 10px 10px;
	}

	.action-btn {
		border: none;
		border-radius: 999px;
		background: transparent;
		color: #6750a4;
		font-size: 14px;
		font-weight: 600;
		line-height: 20px;
		cursor: pointer;
		padding: 10px 12px;
	}
</style>
