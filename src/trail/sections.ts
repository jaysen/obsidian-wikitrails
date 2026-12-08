import type { Trail } from './types';

/**
 * The end of the section a heading starts, as an exclusive block index: the
 * next heading of the same or a higher level, or the end of the trail.
 */
export function sectionEnd(trail: Trail, headingIndex: number): number {
	const heading = trail.blocks[headingIndex];
	if (heading?.kind !== 'heading') return headingIndex + 1;
	for (let i = headingIndex + 1; i < trail.blocks.length; i++) {
		const block = trail.blocks[i];
		if (block?.kind === 'heading' && block.level <= heading.level) return i;
	}
	return trail.blocks.length;
}

/** Start lines of the headings whose sections contain block `blockIndex`, outermost first. */
export function sectionsContaining(trail: Trail, blockIndex: number): number[] {
	const lines: number[] = [];
	trail.blocks.forEach((block, i) => {
		if (block.kind === 'heading' && i < blockIndex && blockIndex < sectionEnd(trail, i)) lines.push(block.span.line);
	});
	return lines;
}

/** How many nodes a heading's section holds. */
export function nodesInSection(trail: Trail, headingIndex: number): number {
	return trail.blocks.slice(headingIndex + 1, sectionEnd(trail, headingIndex)).filter((b) => b.kind === 'node').length;
}
