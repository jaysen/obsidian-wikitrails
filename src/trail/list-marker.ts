/**
 * The one place the plugin reads list syntax itself: the metadata cache
 * records where a list item starts but not where its marker ends.
 *
 * A marker is optional indentation, then `-`, `*`, `+` or `1.`/`1)`, then
 * whitespace, then an optional task box (`[ ]`, `[x]`, …) and whitespace.
 */
const LIST_MARKER = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+(?:\[.\][ \t]+)?/;

/** Length of the list marker at the start of `lineText`, or null if there is none. */
export function listMarkerLength(lineText: string): number | null {
	const match = LIST_MARKER.exec(lineText);
	return match ? match[0].length : null;
}

/**
 * True when `prefix` (the text on a line from the start of the list item up to
 * a link) is nothing but a list marker, so the item starts with that link.
 */
export function startsWithLink(prefix: string): boolean {
	return listMarkerLength(prefix) === prefix.length;
}
