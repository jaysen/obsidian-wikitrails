import type { NodeBlock, Trail } from './types';

/**
 * The walk position is a step: an index into `trail.blocks` that points at a
 * node or a context-note. Headings are never steps. In outline mode
 * (context-notes hidden) only nodes are. Null means the walk hasn't started.
 */

/** Indexes of the nodes on `trail` that point to `filePath`, in walk order. */
export function nodesTargeting(trail: Trail, filePath: string): number[] {
	return trail.nodes.filter((n) => n.target.resolvedPath === filePath).map((n) => n.index);
}

/** Whether block `i` is a step. */
export function isStep(trail: Trail, i: number, outline: boolean): boolean {
	const kind = trail.blocks[i]?.kind;
	return kind === 'node' || (kind === 'context' && !outline);
}

/** The step after `step`, or the first step if the walk hasn't started. Null at the end. */
export function stepAfter(trail: Trail, step: number | null, outline: boolean): number | null {
	for (let i = step === null ? 0 : step + 1; i < trail.blocks.length; i++) {
		if (isStep(trail, i, outline)) return i;
	}
	return null;
}

/** The step before `step`. Null at the start, and before the walk has started. */
export function stepBefore(trail: Trail, step: number | null, outline: boolean): number | null {
	if (step === null) return null;
	for (let i = Math.min(step, trail.blocks.length) - 1; i >= 0; i--) {
		if (isStep(trail, i, outline)) return i;
	}
	return null;
}

/** The block index of node `nodeIndex`, or -1. */
export function blockOfNode(trail: Trail, nodeIndex: number): number {
	return trail.blocks.findIndex((b) => b.kind === 'node' && b.index === nodeIndex);
}

/**
 * The nodes either side of a step: the last node at or before it and the
 * first at or after it. On a node, both are that node. On a context-note,
 * they're the two ends of the jump it belongs to.
 */
export function neighbours(trail: Trail, step: number): { before: NodeBlock | null; after: NodeBlock | null } {
	let before: NodeBlock | null = null;
	let after: NodeBlock | null = null;
	for (const [i, block] of trail.blocks.entries()) {
		if (block.kind !== 'node') continue;
		if (i <= step) before = block;
		if (i >= step) {
			after = block;
			break;
		}
	}
	return { before, after };
}

/**
 * The node to open when the walk moves to context-note `step`, or null to keep
 * `openPath` open. The open note stays if it's the trail note or either end of
 * the context-note's jump. Otherwise the node before opens, or the node after
 * when there's none before (the intro) or its link is broken, so the walk lands
 * on the trail and stays on the context-note.
 */
export function nodeForContext(trail: Trail, step: number, openPath: string | null): NodeBlock | null {
	const { before, after } = neighbours(trail, step);
	const onJump =
		openPath !== null && (openPath === trail.path || [before, after].some((n) => n?.target.resolvedPath === openPath));
	if (onJump) return null;
	return [before, after].find((n) => n?.target.resolvedPath) ?? null;
}

/**
 * Where on `trail` the walk is once `filePath` is open, as a step, or null if
 * the note isn't on the trail. The walk stays put while the open note is one
 * of the current step's neighbours, so a context-note keeps its place with
 * either end of its jump open. Otherwise it tries the node after, then the
 * node before, then the note's first appearance.
 */
export function positionForNote(trail: Trail, filePath: string, current: number | null): number | null {
	const hits = nodesTargeting(trail, filePath);
	if (hits.length === 0) return null;
	if (current !== null) {
		const { before, after } = neighbours(trail, current);
		if ((before && hits.includes(before.index)) || (after && hits.includes(after.index))) return current;
		const candidates = [after ? after.index + 1 : null, before ? before.index - 1 : null];
		for (const candidate of candidates) {
			if (candidate !== null && hits.includes(candidate)) return blockOfNode(trail, candidate);
		}
	}
	return blockOfNode(trail, hits[0] ?? 0);
}

/**
 * Keeps a stored step valid after the trail has been edited or outline mode
 * toggled: pulled back inside the trail, then onto the nearest step at or
 * before it, or failing that the first one after.
 */
export function clampStep(trail: Trail, step: number | null, outline: boolean): number | null {
	if (step === null || trail.blocks.length === 0) return null;
	const at = Math.max(0, Math.min(step, trail.blocks.length - 1));
	if (isStep(trail, at, outline)) return at;
	return stepBefore(trail, at, outline) ?? stepAfter(trail, at, outline);
}

/**
 * The header's position: `3/7` on a node, `3→4/7` on a context-note between
 * nodes 3 and 4, `→1/7` in the intro, `7→/7` in the outro, `–/7` before the start.
 */
export function stepCounter(trail: Trail, step: number | null): string {
	const total = trail.nodes.length;
	const block = step === null ? undefined : trail.blocks[step];
	if (step === null || block === undefined) return `–/${total}`;
	if (block.kind === 'node') return `${block.index + 1}/${total}`;
	const { before, after } = neighbours(trail, step);
	const num = (node: NodeBlock | null) => (node ? String(node.index + 1) : '');
	return `${num(before)}→${num(after)}/${total}`;
}
