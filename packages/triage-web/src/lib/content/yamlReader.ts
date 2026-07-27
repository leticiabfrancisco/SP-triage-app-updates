import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import yaml from 'js-yaml';
import type { z } from 'zod';

/** Parses a raw YAML string into a plain JS value (no validation). */
export function parseYamlFile(raw: string): unknown {
	return yaml.load(raw);
}

const CONTENT_ROOT = join(process.cwd(), 'content');

/**
 * Reads every `.yaml`/`.yml` file in `content/<collectionDir>/`, parses it,
 * and validates it against the given Zod schema. Throws a descriptive error
 * (including the file path and validation details) on the first invalid file.
 */
export async function loadCollection<T>(collectionDir: string, schema: z.ZodType<T>): Promise<T[]> {
	const dir = join(CONTENT_ROOT, collectionDir);
	const files = (await readdir(dir)).filter((name) => name.endsWith('.yaml') || name.endsWith('.yml'));

	const results: T[] = [];
	for (const file of files) {
		const filePath = join(dir, file);
		const raw = await readFile(filePath, 'utf-8');
		const parsed = parseYamlFile(raw);
		const result = schema.safeParse(parsed);
		if (!result.success) {
			throw new Error(`Invalid content file ${filePath}: ${result.error.message}`);
		}
		results.push(result.data);
	}

	return results;
}
