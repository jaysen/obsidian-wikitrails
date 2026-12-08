import type { Trail } from './types';

/** Indexes of the nodes on `trail` that point to `filePath`, in walk order. */
export function nodesTargeting(trail: Trail, filePath: string): number[] {
	return trail.nodes.filter((n) => n.target.resolvedPath === filePath).map((n) => n.index);
}

/**
 * Where on `trail` the walk is once `filePath` is open, or null if the note
 * isn't on the trail. The walk position is a node index, so a note that
 * appears twice is resolved by where the walk already was: the current node,
 * then the next, then the previous, then the note's first appearance.
 */
export function positionForNote(trail: Trail, filePath: string, current: number | null): number | null {
	const hits = nodesTargeting(trail, filePath);
	if (hits.length === 0) return null;
	if (current !== null) {
		for (const candidate of [current, current + 1, current - 1]) {
			if (hits.includes(candidate)) return candidate;
		}
	}
	return hits[0] ?? null;
}

/** Block indexes, inclusive. */
export interface BlockRange {
	from: number;
	to: number;
}

/**
 * The transition into node `nodeIndex`, as a range of `trail.blocks`: the
 * context-notes since the previous node, then the node itself (whose
 * node-context completes the transition). With no node (`null`), the intro:
 * everything before the first node. Null when that range is empty.
 */
export function transitionRange(trail: Trail, nodeIndex: number | null): BlockRange | null {
	const blockOf = (i: number) => trail.blocks.findIndex((b) => b.kind === 'node' && b.index === i);

	if (nodeIndex === null || trail.nodes[nodeIndex] === undefined) {
		const firstNode = trail.nodes.length > 0 ? blockOf(0) : trail.blocks.length;
		return firstNode > 0 ? { from: 0, to: firstNode - 1 } : null;
	}
	const to = blockOf(nodeIndex);
	const from = nodeIndex === 0 ? 0 : blockOf(nodeIndex - 1) + 1;
	return { from, to };
}

/** Keeps a stored node index valid after the trail has been edited. */
export function clampNodeIndex(trail: Trail, index: number | null): number | null {
	if (index === null || trail.nodes.length === 0) return null;
	return Math.max(0, Math.min(index, trail.nodes.length - 1));
}
