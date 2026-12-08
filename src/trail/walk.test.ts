import { describe, expect, it } from 'vitest';
import { dedent } from './block-markdown';
import { loadTestTrail } from './testing/test-vault';
import { clampNodeIndex, nodesTargeting, positionForNote, transitionRange } from './walk';

const trail1 = loadTestTrail('trails/How wiki trails came together.md').trail;
const trail2 = loadTestTrail('trails/Hypertext history (draft).md').trail;
const bush = 'notes/As We May Think.md';

describe('nodesTargeting', () => {
	it('finds a note that appears twice', () => {
		expect(nodesTargeting(trail2, bush)).toEqual([0, 6]);
	});
	it('is empty for a note off the trail', () => {
		expect(nodesTargeting(trail1, 'notes/Zettelkasten.md')).toEqual([]);
	});
});

describe('positionForNote', () => {
	it('picks the first occurrence when arriving from outside', () => {
		expect(positionForNote(trail2, bush, null)).toBe(0);
	});
	it('prefers the next node while walking', () => {
		expect(positionForNote(trail2, bush, 5)).toBe(6);
	});
	it('keeps the current node', () => {
		expect(positionForNote(trail2, bush, 6)).toBe(6);
	});
	it('is null off the trail', () => {
		expect(positionForNote(trail1, 'notes/Zettelkasten.md', 2)).toBeNull();
	});
});

describe('transitionRange', () => {
	// trail 1 blocks: 0 intro, 1 node0, 2 ctx, 3 node1, 4 node2, 5 ctx, 6 node3, …
	it('covers the intro and the first node', () => {
		expect(transitionRange(trail1, 0)).toEqual({ from: 0, to: 1 });
	});
	it('covers the context-notes since the previous node', () => {
		expect(transitionRange(trail1, 3)).toEqual({ from: 5, to: 6 });
	});
	it('is just the node when nodes are adjacent', () => {
		expect(transitionRange(trail1, 2)).toEqual({ from: 4, to: 4 });
	});
	it('is the intro before the first node', () => {
		expect(transitionRange(trail1, null)).toEqual({ from: 0, to: 0 });
	});
	it('includes headings in the intro', () => {
		expect(transitionRange(trail2, null)).toEqual({ from: 0, to: 1 });
	});
});

describe('clampNodeIndex', () => {
	it('pulls a stale index back onto the trail', () => {
		expect(clampNodeIndex(trail1, 40)).toBe(6);
		expect(clampNodeIndex(trail1, null)).toBeNull();
	});
});

describe('dedent', () => {
	it('removes the shared indent only', () => {
		expect(dedent('\t- a\n\t\t- b')).toBe('- a\n\t- b');
	});
});
