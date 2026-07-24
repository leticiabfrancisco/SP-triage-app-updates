# Contract: Keystatic Schema Changes

Documents the exact `keystatic.config.ts` diff this feature requires, so content editors and application code (`lib/content/*.server.ts`) agree on structure. Builds on `012-web-triage-integrations/contracts/keystatic-schema.md`'s original schema.

## `departureLocations` (CHANGED — grouped by country)

```ts
departureLocations: collection({
  label: 'Departure Locations',
  slugField: 'country',
  path: 'content/departure-locations/*',
  schema: {
    country: fields.slug({ name: { label: 'Country code (lowercase ISO, e.g. es, fr, de)' } }),
    locations: fields.array(
      fields.object({
        code: fields.text({ label: 'Location code (unique across all countries, e.g. madrid-t4)' }),
        name: fields.text({ label: 'Location name' }),
        locationType: fields.select({
          label: 'Location type',
          options: [
            { label: 'Airport', value: 'airport' },
            { label: 'Train station', value: 'train_station' },
            { label: 'Cruise port', value: 'cruise_port' },
            { label: 'Dropbox', value: 'dropbox' },
            { label: 'Other', value: 'other' }
          ],
          defaultValue: 'airport'
        })
      }),
      {
        label: 'Departure locations in this country',
        itemLabel: (props) => props.fields.name.value || 'New location'
      }
    )
  }
})
```

`countryOptions`/`EU_27_CODES` derivation is unchanged; it is no longer used inside this collection's schema (the country is now the document's own slug, not a per-location field), but stays exported from `keystatic.config.ts` since nothing else references it.

## `customsApprovalSteps.locationCode` (CHANGED — relationship → text)

```ts
customsApprovalSteps: collection({
  label: 'Customs Approval Steps',
  slugField: 'slug',
  path: 'content/customs-approval-steps/*',
  schema: {
    slug: fields.slug({ name: { label: 'Entry name (internal)' } }),
    locationCode: fields.text({
      label: 'Departure location code (must match a location code in Departure Locations)'
    }),
    steps: fields.array(/* unchanged from the existing schema */)
  }
})
```

`steps` (heading/description/animationPath/image/referenceImage/referenceImageLabel) is byte-for-byte unchanged.

## `routingOutcomeContent` (EXTENDED — new optional fields)

```ts
routingOutcomeContent: collection({
  label: 'Routing Outcome Content',
  slugField: 'slug',
  path: 'content/routing-outcome-content/*',
  schema: {
    slug: fields.slug({ name: { label: 'Entry name (internal)' } }),
    outcome: fields.select({/* unchanged */}),
    heading: languageFields(),
    body: languageFields(),
    animationPath: fields.text({ label: 'Lottie asset path (optional)' }),        // NEW
    image: fields.image({                                                          // NEW
      label: 'Illustration (optional)',
      directory: 'static/images/routing-outcome',
      publicPath: '/images/routing-outcome/'
    }),
    shopperPortalUrl: fields.url({ label: 'Shopper Portal URL (digital-customs / "keep the form" entry only)' })
  }
})
```

## Reader API usage contract (updated expectations)

- `departureLocations.server.ts` MUST call `reader.collections.departureLocations.all()` and flat-map each country entry's `locations[]` into individual `DepartureLocation` runtime objects (`code`, `countryCode: entry.country`, `locationType`, `name`) before caching — see `data-model.md`.
- `customsApprovalSteps.server.ts` is **unchanged**: it already reads `entry.locationCode` as a plain string and matches it against the shopper's selected `DepartureLocation.code` — this continues to work identically once `locationCode` is a `fields.text` value instead of a `fields.relationship` value (both serialize to a plain string in the Reader API).
- `routingOutcomeContent.server.ts` MUST map the new optional `animationPath`/`image` fields onto `RoutingOutcomeContent.animationPath`/`imageSrc`, using the same `?? undefined` pattern already used for `shopperPortalUrl`.
- All three modules keep their existing cache/fallback contract (FR-048): catch any reader error, fall back to the last cached value, then to the static Phase 2 dataset — never throw.
