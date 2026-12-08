/** Test support only: loads trails from wikitrails-test-vault/ through {@link fakeCache}. */
import { readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractTrail } from '../extract';
import type { LinkResolver, Trail } from '../types';
import { fakeCache } from './fake-cache';

const VAULT = fileURLToPath(new URL('../../../wikitrails-test-vault', import.meta.url));

/** Vault-relative paths of every note in the test vault. */
const vaultFiles: string[] = ['notes', 'trails'].flatMap((dir) =>
	readdirSync(join(VAULT, dir))
		.filter((f) => f.endsWith('.md'))
		.map((f) => `${dir}/${f}`),
);

/** Resolves like Obsidian for the cases the test vault uses: relative paths and bare note names. */
export const resolveInTestVault: LinkResolver = (linkpath, sourcePath) => {
	if (linkpath.includes('/')) {
		const path = posix.normalize(posix.join(posix.dirname(sourcePath), linkpath));
		return vaultFiles.includes(path) ? path : null;
	}
	const wanted = linkpath.endsWith('.md') ? linkpath : `${linkpath}.md`;
	return vaultFiles.find((f) => posix.basename(f) === wanted) ?? null;
};

export function readTestVault(path: string): string {
	return readFileSync(join(VAULT, path), 'utf8');
}

export function loadTestTrail(path: string): { trail: Trail; text: string } {
	const text = readTestVault(path);
	return { trail: extractTrail(path, text, fakeCache(text), resolveInTestVault), text };
}
