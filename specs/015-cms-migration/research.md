# Research: CMS Migration (Keystatic Replacement)

**Feature**: 015-cms-migration | **Date**: 2026-07-23

## Decision 1: CMS Platform Selection

### Decision: Sveltia CMS

### Rationale

Sveltia CMS is the strongest fit for our requirements because it:
- Is a static, single-page admin app served from a CDN or bundled with the site — no server, database, or paid hosting required (FR-004b)
- Provides first-class i18n support built from the ground up, with per-field locale control, locale switching UI, and AI-translation integration hooks (FR-002)
- Uses the GitHub API backend with personal access token authentication (FR-004b)
- Supports YAML file format natively with configurable i18n structures (FR-003)
- Is a drop-in replacement for Decap/Netlify CMS config format, with 300+ of their bugs fixed
- Supports editorial workflows (branch-based PRs) as a future option (FR-004a)
- Supports rich-text (markdown) widgets for inline formatting — **superseded 2026-07-23 (T034a gate finding)**: this widget's Data Type outputs Markdown syntax, not HTML; FR-005a is deferred, `description`/`body` use a plain `text` widget instead (see contracts/cms-config.md)
- Actively maintained (v0.172.4, 597 releases, 2.6k GitHub stars)
- Framework-agnostic — no Svelte-specific integration needed (unlike Keystatic which lacks Svelte support)
- Supports array/list fields with drag-and-drop reordering (FR-006)

### Alternatives Considered

| CMS | Verdict | Why Not |
|-----|---------|---------|
| **Decap CMS** | Viable fallback | Older codebase, slower development, Sveltia is its direct successor with better i18n and UX. Same config format means easy switch if needed. |
| **TinaCMS** | Rejected | Requires TinaCloud (hosted backend) or self-hosted backend. Violates FR-004b (no separate infrastructure). GraphQL API adds complexity. |
| **Custom admin UI** | Rejected | Violates Principle III (Simplicity). Building a CMS is months of work for no differentiated value. |
| **Prose.io / CloudCannon** | Not evaluated | Proprietary/closed-source; don't meet the Git-flat-file + self-serve requirements together. |

---

## Decision 2: Content File Structure (i18n approach)

### Decision: Sveltia CMS `single_file` i18n structure with file format migration

### Rationale

Our current YAML format uses locale keys nested within each translatable field:
```yaml
slug: alicante-customs
locationCode: alicante
steps:
  - heading:
      en: "Get Customs approval..."
      fr: "Obtenez l'approbation..."
```

Sveltia CMS's native i18n support requires one of its standard structures. The **`single_file`** structure (all locales in one file with top-level locale keys) is closest to our needs but requires reformatting:
```yaml
en:
  slug: alicante-customs
  locationCode: alicante
  steps:
    - heading: "Get Customs approval..."
      description: "<strong>Departures area</strong>..."
      animationPath: /lottie/alicante-diva.lottie
      referenceImage: /images/customs-approval/alicante-customs/referenceImage.jpg
      referenceImageLabel: "Click here to see the DIVA kiosk"
fr:
  slug: alicante-customs
  locationCode: alicante
  steps:
    - heading: "Obtenez l'approbation..."
      ...
```

**Why migrate the format instead of using manual Object fields:**
- Native locale management UI — editors see a locale switcher, not 7 text fields per heading
- Adding a new locale is a single config line change (FR-012), no schema restructuring
- Built-in locale-aware validation (all required locales must be filled)
- Sveltia's translation features (copy from default locale, AI translation hooks) work out of the box
- Better editor experience aligns with the feature's core goal

**Migration safety:** A deterministic script transforms old→new format. The application reader is refactored simultaneously. Automated output comparison (FR-010, FR-011) verifies zero content loss.

### Alternatives Considered

| Approach | Verdict | Why Not |
|----------|---------|---------|
| Keep current format, use Object widget per locale | Viable but inferior | Worse editor UX (7 fields visible simultaneously), adding locales requires schema changes, no locale validation |
| `multiple_files` structure (one file per locale) | Rejected | Explodes 87 files into 87×7 = 609 files. Harder to reason about, more merge conflicts |
| `multiple_folders` structure | Rejected | Same explosion problem as multiple_files, plus directory restructuring |

---

## Decision 3: Type-Safe Content Loading

### Decision: Zod schemas with build-time validation

### Rationale

Replace the Keystatic Reader API with:
1. **Direct YAML parsing** using a lightweight YAML parser (e.g. `js-yaml`, already available in Node.js ecosystem)
2. **Zod schemas** that define the expected shape of each collection, providing:
   - TypeScript type inference (zero manual type definitions)
   - Runtime validation with clear error messages
   - Build-time validation via a Vite plugin or pre-build script
3. **Locale-aware extraction** — the reader transforms the `single_file` i18n format back into the `Record<string, string>` shape the application already expects

This approach:
- Eliminates the Keystatic dependency entirely
- Catches schema violations at build time (FR-008)
- Produces TypeScript types directly from schemas (no drift between types and validation)
- Is simple to test (pure functions, no API calls)
- Works identically in dev and production (no GitHub Reader vs local reader split)

### Alternatives Considered

| Approach | Verdict | Why Not |
|----------|---------|---------|
| Keep Keystatic Reader for loading only | Rejected | Defeats the purpose; Keystatic remains a dependency |
| TypeScript interfaces + manual validation | Rejected | Types and validation drift apart; no runtime safety |
| JSON Schema | Viable but inferior | Less ergonomic in TypeScript; Zod integrates better with the ecosystem |
| content-collections / Contentlayer | Rejected | Additional framework dependency; Zod is simpler and sufficient |

---

## Decision 4: Authentication Approach

### Decision: GitHub Personal Access Tokens (initial), with OAuth upgrade path

### Rationale

Sveltia CMS supports GitHub backend authentication via:
1. **Personal Access Tokens** — editors paste a fine-grained PAT with repo contents write permission. No infrastructure needed.
2. **OAuth** (future) — requires an external OAuth client (e.g. Cloudflare Worker or Netlify Identity). Deferred until non-technical editors are onboarded.

PATs are appropriate because:
- Editors are technically comfortable (product managers)
- Team is small (1–3 people)
- No infrastructure cost or maintenance
- PATs can be scoped to specific repositories with fine-grained permissions

### Alternatives Considered

| Approach | Verdict | Why Not |
|----------|---------|---------|
| OAuth from day one | Deferred | Requires deploying an OAuth proxy (Cloudflare Worker or similar). Over-engineering for current team size. |
| Netlify Identity / Git Gateway | Rejected | Requires Netlify infrastructure; we deploy on Vercel |

---

## Decision 5: CMS Admin Hosting

### Decision: Embed as a route within the existing SvelteKit app (`/admin`)

### Rationale

Sveltia CMS is loaded via a single HTML file and a script tag pointing to the CDN-hosted CMS bundle. It can be:
- Served as a static route (`/admin/index.html`) within the SvelteKit app
- Deployed to Vercel alongside the app with zero additional configuration
- Configured via a `config.yml` file in the same static directory

This means:
- No additional hosting infrastructure (FR-004b)
- Admin is accessible at `https://[app-domain]/admin`
- Vercel preview deployments include the admin, enabling content verification (FR-009)

---

## Decision 6: Preview / Verification Strategy

### Decision: Leverage Vercel preview deployments

### Rationale

Since every content save produces a Git commit to the main branch:
- Vercel automatically deploys from main → production site reflects changes within ~1–2 minutes
- For the future branch-based workflow: Vercel creates preview deployments per branch/PR

For immediate verification without waiting for deploy:
- The CMS admin can show a basic preview pane (Sveltia CMS supports preview paths)
- Editors can also check the production deploy (auto-deploys from main are fast on Vercel)

This satisfies SC-005 (verify within 5 minutes) without building a separate preview system.
