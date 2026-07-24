import { createReader } from '@keystatic/core/reader';
import { createGitHubReader } from '@keystatic/core/reader/github';
import keystaticConfig from '../../../keystatic.config';

// `createReader(process.cwd(), keystaticConfig)` resolves each collection's
// `path` relative to `process.cwd()`, which IS `packages/triage-web` in dev —
// so collection paths like `content/departure-locations/*` work as-is.
// `createGitHubReader`, however, has no concept of `cwd`: it resolves paths
// relative to the ROOT of the `repo` it's given, which for this monorepo is
// `spivphi-1/shopper-integrator`, not `packages/triage-web`. Without this
// prefix, every collection silently resolves to zero matching files in
// production (no error thrown — `reader.collections.X.all()` just returns
// `[]`), which is why Trip Details showed "No locations available" instead
// of an actual read failure.
const REPO_PATH_PREFIX = 'packages/triage-web';

function withRepoRootPaths(cfg: typeof keystaticConfig): typeof keystaticConfig {
	return {
		...cfg,
		collections: Object.fromEntries(
			Object.entries(cfg.collections ?? {}).map(([key, collection]) => [
				key,
				{ ...collection, path: `${REPO_PATH_PREFIX}/${collection.path}` }
			])
		)
	} as typeof keystaticConfig;
}

/**
 * Returns the Keystatic Reader API instance: GitHub-backed (Cloud) in
 * production, local working-tree reader in development. Server-only.
 */
export function getContentReader() {
	if (process.env.NODE_ENV === 'production') {
		return createGitHubReader(withRepoRootPaths(keystaticConfig), {
			repo: process.env.KEYSTATIC_GITHUB_REPO as `${string}/${string}`,
			token: process.env.KEYSTATIC_GITHUB_TOKEN
		});
	}

	return createReader(process.cwd(), keystaticConfig);
}
