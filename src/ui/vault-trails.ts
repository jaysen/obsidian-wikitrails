import { App, TFile } from 'obsidian';
import { isTrail } from '../trail/detection';
import { extractTrail } from '../trail/extract';
import type { Trail } from '../trail/types';
import { nodesTargeting } from '../trail/walk';

/** A trail and the text its spans point into. */
export interface LoadedTrail {
	trail: Trail;
	text: string;
}

export function isTrailFile(app: App, file: TFile): boolean {
	return file.extension === 'md' && isTrail(app.metadataCache.getFileCache(file)?.frontmatter);
}

/** Reads a trail note and builds its timeline, or null if it isn't a trail or isn't indexed yet. */
export async function loadTrail(app: App, file: TFile): Promise<LoadedTrail | null> {
	const cache = app.metadataCache.getFileCache(file);
	if (!cache || !isTrail(cache.frontmatter)) return null;
	const text = await app.vault.cachedRead(file);
	const resolve = (linkpath: string, sourcePath: string) =>
		app.metadataCache.getFirstLinkpathDest(linkpath, sourcePath)?.path ?? null;
	return { trail: extractTrail(file.path, text, cache, resolve), text };
}

export async function loadTrailAt(app: App, path: string): Promise<LoadedTrail | null> {
	const file = app.vault.getFileByPath(path);
	return file ? loadTrail(app, file) : null;
}

/**
 * The trails with a node on `file`, by name. Backlinks narrow the search; a
 * backlink only counts if it's a node, not a reference.
 */
export async function trailsThrough(app: App, file: TFile): Promise<LoadedTrail[]> {
	const { resolvedLinks } = app.metadataCache;
	const candidates = app.vault
		.getMarkdownFiles()
		.filter((f) => resolvedLinks[f.path]?.[file.path] !== undefined && isTrailFile(app, f));
	const loaded = await Promise.all(candidates.map((f) => loadTrail(app, f)));
	return loaded
		.filter((t): t is LoadedTrail => t !== null && nodesTargeting(t.trail, file.path).length > 0)
		.sort((a, b) => a.trail.name.localeCompare(b.trail.name));
}
