# Contract: Content Reader API

**Feature**: 015-cms-migration | **Date**: 2026-07-23

## Purpose

Defines the public interface of the content loading layer that replaces the Keystatic Reader API. This module is consumed by SvelteKit page server loaders.

## Module Location

`packages/triage-web/src/lib/content/yamlReader.ts`

## Public API

### `getCustomsApprovalSteps(locationCode: string): Promise<CustomsApprovalStep[]>`

Returns the ordered list of steps for a given departure location code.

**Input**: `locationCode` — a string matching a departure location code (e.g. `"alicante"`)

**Output**: Array of `CustomsApprovalStep` objects. Returns the static fallback if no entry matches.

```typescript
interface CustomsApprovalStep {
  heading: Record<string, string>;       // locale → translated heading
  description: Record<string, string>;   // locale → translated description (HTML)
  animationPath?: string;
  imageSrc?: string;
  referenceImageSrc?: string;
  referenceImageLabel?: Record<string, string>;
}
```

**Field mapping note**: The YAML schema stores `referenceImage` (path string). The reader maps this to `referenceImageSrc` in the output interface (matching the current Keystatic-based implementation's field names). Similarly, `imageSrc` in the output corresponds to a computed/derived value from the stored schema. Implementers must preserve these output field names exactly.

### `getDepartureLocations(countryCode: string): Promise<DepartureLocation[]>`

Returns the list of departure locations for a given country.

**Input**: `countryCode` — lowercase ISO 3166-1 alpha-2 code (e.g. `"es"`)

**Output**: Array of `DepartureLocation` objects. Returns empty array if country not found.

```typescript
interface DepartureLocation {
  code: string;
  name: string;
  locationType: 'airport' | 'train_station' | 'cruise_port' | 'dropbox' | 'other';
}
```

### `getRoutingOutcomeContent(outcome: string): Promise<RoutingOutcomeContent | null>`

Returns the content for a given routing outcome type.

**Input**: `outcome` — one of `"digital-customs"` or `"send-to-planet"`

**Output**: `RoutingOutcomeContent` object or `null` if not found.

```typescript
interface RoutingOutcomeContent {
  slug: string;
  outcome: string;
  heading: Record<string, string>;
  body: Record<string, string>;
  animationPath?: string;
  imageSrc?: string;
  shopperPortalUrl?: string;
}
```

## Behavioural Contract

1. **Identical output shape**: The functions return the same TypeScript types as the current Keystatic-based implementation. Callers (`+page.server.ts` files) require zero changes.

2. **File system reading**: In all environments (dev + production), content is read from the file system at build time or server startup. No GitHub API calls at runtime (unlike current Keystatic GitHub Reader).

3. **Caching**: Results are cached in memory with configurable TTL (default: 4 minutes, matching current implementation).

4. **Validation**: Content is validated against Zod schemas on load. Invalid files throw a descriptive error that includes the file path and validation failure details.

5. **Fallback**: `getCustomsApprovalSteps` returns a static fallback for unknown location codes (existing behaviour preserved).

## Migration Compatibility

The output of each function must be byte-for-byte identical to the current Keystatic-based implementation for the same input. This is verified by the migration comparison test suite.
