import { writable } from 'svelte/store';

export interface FlowState {
	countryOfPurchase: string | null;
	departureCountry: string | null;
	departureCountryManuallySet: boolean;
	departureLocation: string | null;
	departureDate: string | null;
}

const STORAGE_KEY = 'triage-web-flow';

function defaultState(): FlowState {
	return {
		countryOfPurchase: null,
		departureCountry: null,
		departureCountryManuallySet: false,
		departureLocation: null,
		departureDate: null
	};
}

function safeReadState(): FlowState {
	try {
		const raw = sessionStorage.getItem(STORAGE_KEY);
		if (!raw) return defaultState();
		return { ...defaultState(), ...JSON.parse(raw) };
	} catch {
		return defaultState();
	}
}

function safeWriteState(state: FlowState): void {
	try {
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
	} catch {
		// Graceful degradation: sessionStorage unavailable
	}
}

export const flowState = writable<FlowState>(safeReadState());

function update(mutate: (state: FlowState) => FlowState): void {
	flowState.update((state) => {
		const next = mutate(state);
		safeWriteState(next);
		return next;
	});
}

export function setCountryOfPurchase(code: string): void {
	update((state) => ({
		...state,
		countryOfPurchase: code,
		departureCountry: state.departureCountryManuallySet ? state.departureCountry : code
	}));
}

export function setDepartureCountry(code: string, manual: boolean): void {
	update((state) => {
		if (!manual && state.departureCountryManuallySet) {
			return state;
		}

		return {
			...state,
			departureCountry: code,
			departureCountryManuallySet: manual ? true : state.departureCountryManuallySet,
			departureLocation: state.departureCountry === code ? state.departureLocation : null
		};
	});
}

export function setDepartureLocation(code: string | null): void {
	update((state) => ({ ...state, departureLocation: code }));
}

export function setDepartureDate(isoDate: string): void {
	update((state) => ({ ...state, departureDate: isoDate }));
}

/** Pure, storage-only read — safe to call from universal `+page.ts` load functions. */
export function readFlowState(): FlowState {
	return safeReadState();
}

/** Resets in-memory and persisted state to defaults (tests / future use). */
export function resetFlowState(): void {
	const state = defaultState();
	flowState.set(state);
	safeWriteState(state);
}
