# Data Model: CMS Migration (Keystatic Replacement)

**Feature**: 015-cms-migration | **Date**: 2026-07-23

## Content Collections

### 1. Customs Approval Steps

**File location**: `packages/triage-web/content/customs-approval-steps/{slug}.yaml`
**i18n structure**: `single_file` (all locales in one file)

#### New File Format (post-migration)

```yaml
# Top-level keys are locale codes
en:
  slug: alicante-customs          # i18n: duplicate (same across locales)
  locationCode: alicante           # i18n: duplicate
  steps:
    - heading: "Get Customs approval at DIVA kiosk"
      description: "<strong>Departures area</strong>, 2nd floor, in front of check in desks 130 and 141"
      animationPath: /lottie/alicante-diva.lottie      # i18n: duplicate
      referenceImage: /images/customs-approval/alicante-customs/referenceImage.jpg  # i18n: duplicate
      referenceImageLabel: "Click here to see the DIVA kiosk"
fr:
  slug: alicante-customs
  locationCode: alicante
  steps:
    - heading: "Obtenez l'approbation des douanes au kiosque DIVA"
      description: "<strong>Zone des départs</strong>, 2ème étage, devant les comptoirs d'enregistrement 130 et 141"
      animationPath: /lottie/alicante-diva.lottie
      referenceImage: /images/customs-approval/alicante-customs/referenceImage.jpg
      referenceImageLabel: "Cliquez ici pour voir le kiosque DIVA"
# ... de, es, it, pt, ar
```

#### Fields

| Field | Type | Translatable | Required | Validation |
|-------|------|-------------|----------|------------|
| slug | string | duplicate | yes | URL-safe, unique across collection |
| locationCode | string | duplicate | yes | Must match a departure location code |
| steps | array[0..∞] | true | yes | Min 0, no maximum (empty valid during creation per spec Edge Case; unbounded per FR-006) |
| steps[].heading | string | true | yes | Non-empty for all locales |
| steps[].description | string (HTML) | true | yes | Non-empty; allows `<strong>`, `<em>` |
| steps[].animationPath | string | duplicate | no | Path starting with `/lottie/` |
| steps[].image | string | duplicate | no | Path starting with `/images/` (maps to runtime `imageSrc`) |
| steps[].referenceImage | string | duplicate | no | Path starting with `/images/` |
| steps[].referenceImageLabel | string | true | no | Required if referenceImage is set |

---

### 2. Departure Locations

**File location**: `packages/triage-web/content/departure-locations/{country}.yaml`
**i18n structure**: None (not translatable — no locale-specific fields)

#### File Format (unchanged)

```yaml
country: es
locations:
  - code: alicante
    name: Alicante
    locationType: airport
  - code: barcelona-t1
    name: Barcelona Terminal 1
    locationType: airport
```

#### Fields

| Field | Type | Translatable | Required | Validation |
|-------|------|-------------|----------|------------|
| country | string | no | yes | Lowercase ISO 3166-1 alpha-2 |
| locations | array[1..∞] | no | yes | Min 1 item |
| locations[].code | string | no | yes | Unique across all countries |
| locations[].name | string | no | yes | Non-empty |
| locations[].locationType | enum | no | yes | One of: airport, train_station, cruise_port, dropbox, other |

---

### 3. Routing Outcome Content

**File location**: `packages/triage-web/content/routing-outcome-content/{slug}.yaml`
**i18n structure**: `single_file` (all locales in one file)

#### New File Format (post-migration)

```yaml
en:
  slug: digital-customs
  outcome: digital-customs             # i18n: duplicate
  heading: "Keep the paper form and complete your refund request in the Shopper Portal"
  body: "Add your card details securely via our Shopper Portal..."
  animationPath: /lottie/digital-customs-fill-form.lottie  # i18n: duplicate
  shopperPortalUrl: https://shopperportal.weareplanet.com/ # i18n: duplicate
fr:
  slug: digital-customs
  outcome: digital-customs
  heading: "Conservez le formulaire papier et finalisez votre demande..."
  body: "Ajoutez les informations de votre carte en toute sécurité..."
  animationPath: /lottie/digital-customs-fill-form.lottie
  shopperPortalUrl: https://shopperportal.weareplanet.com/
# ... de, es, it, pt, ar
```

#### Fields

| Field | Type | Translatable | Required | Validation |
|-------|------|-------------|----------|------------|
| slug | string | duplicate | yes | URL-safe, unique across collection |
| outcome | enum | duplicate | yes | One of: digital-customs, send-to-planet |
| heading | string | true | yes | Non-empty for all locales |
| body | string | true | yes | Non-empty for all locales |
| animationPath | string | duplicate | no | Path starting with `/lottie/` |
| image | string | duplicate | no | Path starting with `/images/` |
| shopperPortalUrl | string (URL) | duplicate | no | Valid URL |

---

## Zod Schema Definitions

Each collection will have a corresponding Zod schema in `packages/triage-web/src/lib/content/schemas/`.

### Schema: CustomsApprovalSteps

```typescript
import { z } from 'zod';

const locales = ['en', 'fr', 'de', 'es', 'it', 'pt', 'ar'] as const;

const stepSchema = z.object({
  heading: z.string().min(1),
  description: z.string().min(1),
  animationPath: z.string().startsWith('/lottie/').nullable().optional(),
  image: z.string().startsWith('/images/').nullable().optional(),
  referenceImage: z.string().startsWith('/images/').nullable().optional(),
  referenceImageLabel: z.string().optional()
});

const entrySchema = z.object({
  slug: z.string().min(1),
  locationCode: z.string().min(1),
  steps: z.array(stepSchema)  // min 0: empty step list valid per spec Edge Case; no max per FR-006
});

// Full file schema: Record<locale, entrySchema>
export const customsApprovalStepsFileSchema = z.record(
  z.enum(locales),
  entrySchema
);
```

### Schema: DepartureLocations

```typescript
import { z } from 'zod';

const locationTypeEnum = z.enum([
  'airport', 'train_station', 'cruise_port', 'dropbox', 'other'
]);

const locationSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  locationType: locationTypeEnum
});

export const departureLocationsFileSchema = z.object({
  country: z.string().length(2),
  locations: z.array(locationSchema).min(1)
});
```

### Schema: RoutingOutcomeContent

```typescript
import { z } from 'zod';

const locales = ['en', 'fr', 'de', 'es', 'it', 'pt', 'ar'] as const;

const entrySchema = z.object({
  slug: z.string().min(1),
  outcome: z.enum(['digital-customs', 'send-to-planet']),
  heading: z.string().min(1),
  body: z.string().min(1),
  animationPath: z.string().startsWith('/lottie/').nullable().optional(),
  image: z.string().startsWith('/images/').nullable().optional(),
  shopperPortalUrl: z.string().url().nullable().optional()
});

export const routingOutcomeContentFileSchema = z.record(
  z.enum(locales),
  entrySchema
);
```

---

## Relationships

```mermaid
erDiagram
    DEPARTURE_LOCATION ||--o{ CUSTOMS_GUIDE_ENTRY : "locationCode references code"
    CUSTOMS_GUIDE_ENTRY ||--|{ STEP : "contains ordered"
    ROUTING_OUTCOME ||--|| OUTCOME_TYPE : "categorized by"

    DEPARTURE_LOCATION {
        string country PK
        array locations
    }

    CUSTOMS_GUIDE_ENTRY {
        string slug PK
        string locationCode FK
        array steps
    }

    STEP {
        string heading "i18n"
        string description "i18n, HTML"
        string animationPath "optional"
        string referenceImage "optional"
        string referenceImageLabel "i18n, optional"
    }

    ROUTING_OUTCOME {
        string slug PK
        enum outcome
        string heading "i18n"
        string body "i18n"
        string animationPath "optional"
        string shopperPortalUrl "optional"
    }
```

---

## Migration Transformation

**Direction**: Old format → New format (deterministic, reversible)

**Rule for translatable collections** (customs-approval-steps, routing-outcome-content):
1. Read the old YAML file
2. For each locale in [en, fr, de, es, it, pt, ar]:
   - Create a locale entry at the top level
   - For each translatable field: extract the locale's value
   - For each non-translatable field: copy as-is (duplicate)
3. Write the new YAML file

**Rule for non-translatable collections** (departure-locations):
- No transformation needed; format is unchanged

**Verification**: Parse both old and new files, produce normalized `Record<locale, value>` output for each field, compare byte-for-byte.
