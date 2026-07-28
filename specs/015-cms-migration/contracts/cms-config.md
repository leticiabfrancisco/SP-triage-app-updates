# Contract: CMS Admin Configuration (config.yml)

**Feature**: 015-cms-migration | **Date**: 2026-07-23

## Purpose

Defines the Sveltia CMS configuration file that controls the admin interface — collections, fields, i18n settings, and backend configuration. This file is the primary interface between the CMS and the content model.

## File Location

`packages/triage-web/static/admin/config.yml`

## Configuration Schema

```yaml
# Backend configuration
backend:
  name: github
  repo: spivphi-1/shopper-integrator  # GitHub org/repo
  branch: main
  base_url: ""  # Empty for PAT auth; set to OAuth proxy URL later
  # Monorepo: all paths are relative to repo root
  # Content paths must include packages/triage-web/ prefix

# i18n configuration
i18n:
  structure: single_file
  locales: [en, fr, de, es, it, pt, ar]
  default_locale: en

# Media storage
media_folder: packages/triage-web/static/images
public_folder: /images

# Collections
collections:
  - name: customs-approval-steps
    label: Customs Approval Steps
    folder: packages/triage-web/content/customs-approval-steps
    format: yaml
    extension: yaml # format:yaml defaults to the .yml extension; our files are .yaml
    i18n: true
    slug: "{{slug}}"
    fields:
      - { name: slug, label: Slug, widget: string, i18n: duplicate }
      - { name: locationCode, label: Location Code, widget: string, i18n: duplicate }
      - name: steps
        label: Steps
        widget: list
        i18n: true
        min: 0  # Empty step list valid during creation (spec Edge Case)
        # No max: unbounded step count per FR-006
        fields:
          - { name: heading, label: Heading, widget: string, i18n: true }
          - { name: description, label: Description, widget: text, i18n: true }
          - { name: animationPath, label: Animation Path, widget: string, i18n: duplicate, required: false }
          - { name: image, label: Illustration, widget: image, i18n: duplicate, required: false }
          - { name: referenceImage, label: Reference Image, widget: image, i18n: duplicate, required: false }
          - { name: referenceImageLabel, label: Reference Image Label, widget: string, i18n: true, required: false }

  - name: departure-locations
    label: Departure Locations
    folder: packages/triage-web/content/departure-locations
    format: yaml
    extension: yaml
    slug: "{{country}}"
    fields:
      - { name: country, label: Country Code, widget: string }
      - name: locations
        label: Locations
        widget: list
        fields:
          - { name: code, label: Location Code, widget: string }
          - { name: name, label: Location Name, widget: string }
          - name: locationType
            label: Location Type
            widget: select
            options: [airport, train_station, cruise_port, dropbox, other]

  - name: routing-outcome-content
    label: Routing Outcome Content
    folder: packages/triage-web/content/routing-outcome-content
    format: yaml
    extension: yaml
    i18n: true
    slug: "{{slug}}"
    fields:
      - { name: slug, label: Slug, widget: string, i18n: duplicate }
      - name: outcome
        label: Outcome Type
        widget: select
        options: [digital-customs, send-to-planet]
        i18n: duplicate
      - { name: heading, label: Heading, widget: string, i18n: true }
      - { name: body, label: Body, widget: text, i18n: true }
      - { name: animationPath, label: Animation Path, widget: string, i18n: duplicate, required: false }
      - { name: image, label: Image, widget: image, i18n: duplicate, required: false }
      - { name: shopperPortalUrl, label: Shopper Portal URL, widget: string, i18n: duplicate, required: false }
```

## Key Design Decisions

1. **`description`/`body` use a plain `text` widget (multi-line), not `markdown`/`richtext`**: T034a's gate check (2026-07-23) found Sveltia CMS's `richtext`/`markdown` widget's Data Type is a **Markdown string** — HTML output is an explicitly listed "future plan", not yet supported. Using it would silently convert existing inline `<strong>`/`<em>` HTML into Markdown syntax (`**bold**`) on first save, corrupting content the app already renders as `{@html ...}`. Falls back to a plain multi-line `text` widget per FR-005a's deferral: editors can still view/edit the raw HTML source directly, but without a bold/italic toolbar. FR-005a rich-text editing is DEFERRED to a future iteration pending Sveltia CMS HTML output support (or a custom field type).

2. **`i18n: duplicate` for non-translatable fields**: Ensures these fields appear read-only in non-default locales and retain their value across all locales.

3. **`departure-locations` has no i18n**: Location names and codes are not translated; file format is unchanged.

4. **All content paths include `packages/triage-web/` prefix**: Required for monorepo support (FR-004).

5. **`extension: yaml` explicitly set on all 3 collections**: found via live QA (2026-07-23) — Sveltia CMS's `format: yaml` defaults to the `.yml` extension, not `.yaml`. Since every content file in this repo uses `.yaml`, omitting this option caused all 3 collections to silently show 0 entries (no error banner; the folder path/auth were correct, the file-extension filter just matched nothing). Always set `extension` explicitly when a collection's real file extension differs from the format's documented default.

## Constraints

- The `backend.repo` value must match the actual GitHub repository.
- The `media_folder` must be relative to repo root (monorepo constraint).
- No maximum step count per customs entry (per FR-006, clarified 2026-07-23 — supersedes the prior Keystatic 2-step cap). Minimum 0 (empty step list valid during initial creation per spec Edge Case).
- Adding a new locale: add to `i18n.locales` array — one line change.
