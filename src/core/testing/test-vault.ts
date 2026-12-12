/**
 * Test support only: loads the trail fixtures through {@link fakeCache}.
 *
 * The fixtures are frozen copies of the three test-vault trails as first
 * written (see wikitrails-test-vault/README.md), so editing the vault while
 * trying the plugin doesn't break the tests.
 */
import { readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractTrail } from '../extract';
import type { LinkResolver, Trail } from '../types';
import { fakeCache } from './fake-cache';

const FIXTURES = fileURLToPath(new URL('./fixtures', import.meta.url));

/** The notes in the test vault when the fixtures were written. */
const NOTES = [
	'As We May Think.md',
	'Claude.md',
	'Engelbart NLS.md',
	'Evergreen notes.md',
	'Federated Wiki.md',
	'Guided tours.md',
	'HyperCard.md',
	'Memex.md',
	'Obsidian WikiTrails Plugin.md',
	'Project Xanadu.md',
	'Ted Nelson.md',
	'Transclusion.md',
	'WikiTrails Idea.md',
	'WikiTrails PriorArt.md',
	'WikiWikiWeb.md',
	'Wikipedia.md',
	'Working with the garage door up.md',
	'World Wide Web.md',
	'Zettelkasten.md',
	'conversation-trails.md',
];

const TRAILS = ['How wiki trails came together.md', 'Hypertext history (draft).md', 'WikiTrails Example.md'];

/** Vault-relative paths of every note the fixtures can link to. */
const vaultFiles: string[] = [...NOTES.map((n) => `notes/${n}`), ...TRAILS.map((t) => `trails/${t}`)];

/** Resolves like Obsidian for the cases the fixtures use: relative paths and bare note names. */
export const resolveInTestVault: LinkResolver = (linkpath, sourcePath) => {
	if (linkpath.includes('/')) {
		const path = posix.normalize(posix.join(posix.dirname(sourcePath), linkpath));
		return vaultFiles.includes(path) ? path : null;
	}
	const wanted = linkpath.endsWith('.md') ? linkpath : `${linkpath}.md`;
	return vaultFiles.find((f) => posix.basename(f) === wanted) ?? null;
};

/** Loads a fixture by its vault path, such as `trails/WikiTrails Example.md`. */
export function loadTestTrail(path: string): { trail: Trail; text: string } {
	const text = readFileSync(join(FIXTURES, posix.basename(path)), 'utf8');
	return { trail: extractTrail(path, text, fakeCache(text), resolveInTestVault), text };
}
