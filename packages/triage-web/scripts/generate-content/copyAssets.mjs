/**
 * Copies a referenced static asset from `specs/content/**` into
 * `packages/triage-web/static/**`, de-duplicating already-copied
 * generic/shared assets (per contracts/content-generation-script.md's
 * Asset copying rule). Not imported by any application code path.
 */
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const alreadyCopied = new Set();

function copyOne({ specsContentDir, staticDir, srcRelPath, destRelPath }) {
	if (!srcRelPath) return undefined;

	const srcPath = join(specsContentDir, srcRelPath);
	const destPath = join(staticDir, destRelPath);
	const publicPath = `/${destRelPath}`;

	if (alreadyCopied.has(destPath) || existsSync(destPath)) {
		return { publicPath, copied: false };
	}

	if (!existsSync(srcPath)) {
		console.warn(`[generate-content] Skipping missing source asset: ${srcRelPath}`);
		return undefined;
	}

	mkdirSync(dirname(destPath), { recursive: true });
	copyFileSync(srcPath, destPath);
	alreadyCopied.add(destPath);

	return { publicPath, copied: true };
}

export const copyAssets = { copyOne };
