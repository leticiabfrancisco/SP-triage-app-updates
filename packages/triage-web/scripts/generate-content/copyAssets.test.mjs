import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { copyAssets } from './copyAssets.mjs';

function makeWorkspace() {
	const root = mkdtempSync(join(tmpdir(), 'copy-assets-test-'));
	const specsContentDir = join(root, 'specs-content');
	const staticDir = join(root, 'static');
	mkdirSync(join(specsContentDir, 'images', 'austria'), { recursive: true });
	mkdirSync(join(specsContentDir, 'animations', 'default'), { recursive: true });
	writeFileSync(join(specsContentDir, 'images', 'austria', 'step2a-at.svg'), '<svg>a</svg>');
	writeFileSync(join(specsContentDir, 'animations', 'default', 'generic.lottie'), 'lottie-bytes');
	return { root, specsContentDir, staticDir };
}

test('copies a referenced asset and rewrites its YAML field to the new public path', () => {
	const { specsContentDir, staticDir, root } = makeWorkspace();

	const { publicPath } = copyAssets.copyOne({
		specsContentDir,
		staticDir,
		srcRelPath: '/images/austria/step2a-at.svg',
		destRelPath: 'images/customs-approval/vienna-customs/step2a-at.svg'
	});

	assert.equal(publicPath, '/images/customs-approval/vienna-customs/step2a-at.svg');
	assert.ok(existsSync(join(staticDir, 'images', 'customs-approval', 'vienna-customs', 'step2a-at.svg')));
	rmSync(root, { recursive: true, force: true });
});

test('copies a shared/generic asset once and reuses it across multiple locations without duplicating the copy', () => {
	const { specsContentDir, staticDir, root } = makeWorkspace();

	const first = copyAssets.copyOne({
		specsContentDir,
		staticDir,
		srcRelPath: '/animations/default/generic.lottie',
		destRelPath: 'lottie/generic.lottie'
	});
	const second = copyAssets.copyOne({
		specsContentDir,
		staticDir,
		srcRelPath: '/animations/default/generic.lottie',
		destRelPath: 'lottie/generic.lottie'
	});

	assert.equal(first.publicPath, second.publicPath);
	assert.equal(first.copied, true);
	assert.equal(second.copied, false);
	const content = readFileSync(join(staticDir, 'lottie', 'generic.lottie'), 'utf-8');
	assert.equal(content, 'lottie-bytes');
	rmSync(root, { recursive: true, force: true });
});

test('returns undefined when srcRelPath is empty (no asset referenced)', () => {
	const { specsContentDir, staticDir, root } = makeWorkspace();

	const result = copyAssets.copyOne({
		specsContentDir,
		staticDir,
		srcRelPath: '',
		destRelPath: 'images/customs-approval/vienna-customs/step2a-at.svg'
	});

	assert.equal(result, undefined);
	rmSync(root, { recursive: true, force: true });
});

test('returns undefined and warns (does not throw) when the referenced source file does not exist', () => {
	const { specsContentDir, staticDir, root } = makeWorkspace();

	const result = copyAssets.copyOne({
		specsContentDir,
		staticDir,
		srcRelPath: '/images/austria/missing.svg',
		destRelPath: 'images/customs-approval/vienna-customs/missing.svg'
	});

	assert.equal(result, undefined);
	rmSync(root, { recursive: true, force: true });
});
