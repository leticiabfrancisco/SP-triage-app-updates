# Translation Key Contract: Web Triage App — Phase 2 Core Flow Screens

**Feature**: 011-web-triage-core-screens | **Date**: 2026-07-17

Extends the Phase 1 `TranslationKey` union (`specs/010-web-triage-app/data-model.md`). Every key below MUST have a non-empty entry in all 7 language bundles (en/fr/de/es/it/pt/ar) per FR-042/SC-015. Files are split by domain per Research Task 4 to respect the 150-line file cap.

## New keys by domain file

### `translations/{lang}/countryOfPurchase.ts`
- `countryOfPurchase.heading`
- `countryOfPurchase.subtitle`
- `countryOfPurchase.label` (dropdown accessible name)
- `countryOfPurchase.continue`
- `countryOfPurchase.back`

### `translations/{lang}/tripDetails.ts`
- `tripDetails.heading`
- `tripDetails.departureCountry.label`
- `tripDetails.departureLocation.label`
- `tripDetails.departureLocation.empty` ("No locations available")
- `tripDetails.departureDate.label`
- `tripDetails.continue`
- `tripDetails.back`

### `translations/{lang}/instructions.ts`
- `instructions.customsApproval.heading`
- `instructions.customsApproval.body`
- `instructions.sendToPlanet.heading`
- `instructions.sendToPlanet.body`
- `instructions.digitalCustoms.heading`
- `instructions.digitalCustoms.body`
- `instructions.lottie.fallbackAlt` (alt text for the static fallback image)
- `instructions.back`

## Separate lookup tables (NOT part of `TranslationKey`, see Research Task 4)

- `lib/countries/names.ts` — `Record<languageCode, Record<eu27Code, string>>`, one localized display name per EU-27 country per language. Used by `CountrySelect.svelte` for both the Country of Purchase and Trip Details departure-country dropdowns.
- `lib/trip/locations.ts` — each `DepartureLocation.name` is a `Record<languageCode, string>` co-located with that location's `code`/`countryCode`.

## Coverage verification

SC-015 requires a translation-key coverage check. Extend the existing (or add a new) unit test that:
1. Imports all 7 language bundles' merged `TranslationKey` maps.
2. Asserts every key present in `en` is present (non-empty string) in every other language.
3. Asserts every EU-27 code has an entry in `lib/countries/names.ts` for every language.
