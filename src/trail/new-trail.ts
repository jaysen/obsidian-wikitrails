/** The text of a new trail note: front matter with a fresh ID, then an empty bullet for the intro. */
export function newTrailText(id: string, date: string): string {
	return ['---', 'type: trail', `id: ${id}`, `date: ${date}`, 'status: draft', '---', '- '].join('\n');
}

/** The first of `Untitled trail`, `Untitled trail 1`, `Untitled trail 2`… for which `taken` is false. */
export function untitledTrailName(taken: (name: string) => boolean): string {
	const base = 'Untitled trail';
	if (!taken(base)) return base;
	let n = 1;
	while (taken(`${base} ${n}`)) n++;
	return `${base} ${n}`;
}
