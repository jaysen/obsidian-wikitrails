import type { FrontMatterCache } from 'obsidian';

/** A note is a trail if its front matter has `type: trail`. */
export function isTrail(frontmatter: FrontMatterCache | undefined): boolean {
	return frontmatter?.type === 'trail';
}

/** The trail's front matter `id`, or null. */
export function trailId(frontmatter: FrontMatterCache | undefined): string | null {
	const id: unknown = frontmatter?.id;
	return typeof id === 'string' && id.length > 0 ? id : null;
}
