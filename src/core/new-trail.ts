/** The text of a new trail note: front matter with a fresh ID, then an empty bullet for the intro. */
export function newTrailText(id: string, date: string): string {
	return ['---', 'type: trail', `id: ${id}`, `date: ${date}`, 'status: draft', '---', '- '].join('\n');
}

/**
 * The first of `Untitled trail`, `Untitled trail 1`, `Untitled trail 2`… with no
 * file of that name in the folder. `existing` is the folder's file names, with
 * extensions. Case is ignored, as on macOS and Windows, where `untitled trail.md`
 * would clash.
 */
export function untitledTrailName(existing: Iterable<string>): string {
	const names = new Set(Array.from(existing, (name) => name.toLowerCase()));
	const taken = (name: string) => names.has(`${name}.md`.toLowerCase());
	const base = 'Untitled trail';
	if (!taken(base)) return base;
	let n = 1;
	while (taken(`${base} ${n}`)) n++;
	return `${base} ${n}`;
}
