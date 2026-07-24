# Contract: Keystatic Schema & Reader API Surface

This is not a network API contract (Keystatic Cloud's admin UI is external); it documents the **shape** that `keystatic.config.ts` MUST define and that `lib/content/*.server.ts` MUST consume, so content editors and application code agree on structure.

## `keystatic.config.ts` (new, at `packages/triage-web` root)

```ts
import { config, collection, fields } from '@keystatic/core';

const languageFields = () =>
  fields.object({
    en: fields.text({ label: 'English' }),
    fr: fields.text({ label: 'Français' }),
    de: fields.text({ label: 'Deutsch' }),
    es: fields.text({ label: 'Español' }),
    it: fields.text({ label: 'Italiano' }),
    pt: fields.text({ label: 'Português' }),
    ar: fields.text({ label: 'العربية' })
  });

export default config({
  storage: { kind: 'cloud' },
  cloud: { project: 'planet/triage-web' }, // exact project slug confirmed during implementation
  collections: {
    departureLocations: collection({
      label: 'Departure Locations',
      slugField: 'code',
      path: 'content/departure-locations/*',
      schema: {
        code: fields.slug({ name: { label: 'Location name' } }), // stable id generated once from name at creation; NOT re-derived on later name edits — this is the FK used by customsApprovalSteps.locationCode and the value persisted in FlowState.departureLocation
        name: fields.text({ label: 'Location name' }), // untranslated display name, editable independently of `code`
        country: fields.select({
          label: 'Country (dropdown bucket)',
          options: /* EU-27 options, generated from lib/countries/eu27.ts */ [],
          defaultValue: 'es'
        }),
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
      }
    }),
    customsApprovalSteps: collection({
      label: 'Customs Approval Steps',
      slugField: 'slug',
      path: 'content/customs-approval-steps/*',
      schema: {
        slug: fields.slug({ name: { label: 'Entry name (internal)' } }),
        locationCode: fields.relationship({
          label: 'Departure location',
          collection: 'departureLocations'
        }),
        steps: fields.array(
          fields.object({
            heading: languageFields(),
            description: languageFields(),
            animationPath: fields.text({ label: 'Lottie asset path (optional)' }),
            image: fields.image({ label: 'Illustration (optional)', directory: 'public/images/customs-approval' }),
            referenceImage: fields.image({
              label: '"See Customs location" reference image (optional)',
              directory: 'public/images/customs-approval'
            }),
            referenceImageLabel: languageFields()
          }),
          { label: 'Sub-steps (1–2; two for before/after-security variants)', validation: { length: { min: 1, max: 2 } } }
        )
      }
    }),
    routingOutcomeContent: collection({
      label: 'Routing Outcome Content',
      slugField: 'outcome',
      path: 'content/routing-outcome-content/*',
      schema: {
        outcome: fields.select({
          label: 'Routing outcome',
          options: [
            { label: 'Digital customs (keep the form)', value: 'digital-customs' },
            { label: 'Send form to Planet', value: 'send-to-planet' }
          ],
          defaultValue: 'send-to-planet'
        }),
        heading: languageFields(),
        body: languageFields(),
        shopperPortalUrl: fields.url({
          label: 'Shopper Portal URL (digital-customs / "keep the form" entry only)'
        })
      }
    })
  }
});
```

## Reader API usage contract (`lib/content/keystaticReader.ts`)

```ts
import { createReader } from '@keystatic/core/reader';
import { createGitHubReader } from '@keystatic/core/reader/github';
import keystaticConfig from '../../../keystatic.config';

export function getContentReader() {
  return process.env.NODE_ENV === 'production'
    ? createGitHubReader(keystaticConfig, {
        repo: process.env.KEYSTATIC_GITHUB_REPO!,
        token: process.env.KEYSTATIC_GITHUB_TOKEN
      })
    : createReader(process.cwd(), keystaticConfig);
}
```

- `departureLocations.server.ts` MUST call `reader.collections.departureLocations.all()`, map each entry to the `DepartureLocation` runtime shape (data-model.md), and pass the result through `contentCache.ts` with a TTL under 5 minutes.
- `customsApprovalSteps.server.ts` MUST call `reader.collections.customsApprovalSteps.all()`, look up the entry whose `locationCode` matches the shopper's selected `DepartureLocation.code`, and map it to the `CustomsApprovalStep[]` runtime shape (data-model.md), applying the same cache/fallback wrapper.
- `routingOutcomeContent.server.ts` MUST call `reader.collections.routingOutcomeContent.all()` and map the two entries (`digital-customs`, `send-to-planet`) to the `RoutingOutcomeContent` runtime shape (data-model.md), applying the same cache/fallback wrapper.
- All three modules MUST catch any thrown error from the reader call and return the last cached value (if present) or the hardcoded Phase 2 fallback dataset (if not) — they MUST NOT let a Keystatic/GitHub error propagate to the SvelteKit load function (FR-048).

## Environment variables (new)

| Variable | Required in | Purpose |
|---|---|---|
| `KEYSTATIC_GITHUB_REPO` | Production (Vercel) | `owner/repo` for the content-only Keystatic Cloud–managed repo (or this repo, if content lives alongside code — confirmed during implementation) |
| `KEYSTATIC_GITHUB_TOKEN` | Production (Vercel) | Read-only PAT/GitHub App token scoped to the content repo, used only server-side by the Reader API |
