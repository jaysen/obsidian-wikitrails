/** Path bookkeeping for the trail index: which tracked paths a rename or delete touches. */

/** The tracked paths at `path`: the file itself, or every one inside it if it's a folder. */
export function pathsUnder(paths: Iterable<string>, path: string): string[] {
	const prefix = `${path}/`;
	return Array.from(paths).filter((p) => p === path || p.startsWith(prefix));
}

/** Where a rename moves each tracked path: the file itself, or every one inside a renamed folder. */
export function movedPaths(paths: Iterable<string>, oldPath: string, newPath: string): { from: string; to: string }[] {
	return pathsUnder(paths, oldPath).map((from) => ({ from, to: newPath + from.slice(oldPath.length) }));
}
