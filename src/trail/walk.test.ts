import { describe, expect, it } from 'vitest';
import { dedent } from './block-markdown';
import { loadTestTrail } from './testing/test-vault';
import {
	blockOfNode,
	clampStep,
	isStep,
	neighbours,
	nodeForContext,
	nodesTargeting,
	positionForNote,
	stepAfter,
	stepBefore,
	stepCounter,
} from './walk';

// trail 1 blocks: 0 intro, 1 n0, 2 ctx, 3 n1, 4 n2, 5 ctx, 6 n3, 7 ctx, 8 n4, 9 n5, 10 n6, 11 outro
const trail1 = loadTestTrail('trails/How wiki trails came together.md').trail;
// trail 2 blocks: 0 intro, 1 heading, 2 n0 Bush, 3 n1, 4 ctx, 5 n2, 6 heading, 7 ctx, 8 n3, …, 13 n6 Bush, …, 17 outro
const trail2 = loadTestTrail('trails/Hypertext history (draft).md').trail;
const bush = 'notes/As We May Think.md';
const priorArt = 'notes/WikiTrails PriorArt.md';
const conversation = 'notes/conversation-trails.md';

describe('nodesTargeting', () => {
	it('finds a note that appears twice', () => {
		expect(nodesTargeting(trail2, bush)).toEqual([0, 6]);
	});
	it('is empty for a note off the trail', () => {
		expect(nodesTargeting(trail1, 'notes/Zettelkasten.md')).toEqual([]);
	});
});

describe('steps', () => {
	it('are nodes and context-notes, never headings', () => {
		expect(isStep(trail2, 0, false)).toBe(true);
		expect(isStep(trail2, 1, false)).toBe(false);
		expect(isStep(trail2, 2, false)).toBe(true);
	});
	it('are nodes only in outline mode', () => {
		expect(isStep(trail1, 0, true)).toBe(false);
		expect(isStep(trail1, 1, true)).toBe(true);
	});
	it('start at the intro', () => {
		expect(stepAfter(trail1, null, false)).toBe(0);
		expect(stepAfter(trail1, null, true)).toBe(1);
	});
	it('go through context-notes', () => {
		expect(stepAfter(trail1, 1, false)).toBe(2);
		expect(stepBefore(trail1, 3, false)).toBe(2);
	});
	it('skip context-notes in outline mode', () => {
		expect(stepAfter(trail1, 1, true)).toBe(3);
		expect(stepBefore(trail1, 3, true)).toBe(1);
	});
	it('skip headings', () => {
		expect(stepAfter(trail2, 0, false)).toBe(2);
		expect(stepBefore(trail2, 7, false)).toBe(5);
	});
	it('stop at the ends', () => {
		expect(stepAfter(trail1, 11, false)).toBeNull();
		expect(stepBefore(trail1, 0, false)).toBeNull();
		expect(stepBefore(trail1, null, false)).toBeNull();
	});
});

describe('neighbours', () => {
	it('of a node are the node itself', () => {
		const { before, after } = neighbours(trail1, 3);
		expect([before?.index, after?.index]).toEqual([1, 1]);
	});
	it('of a context-note are the ends of its jump', () => {
		const { before, after } = neighbours(trail1, 2);
		expect([before?.index, after?.index]).toEqual([0, 1]);
	});
	it('of the intro and outro have one end', () => {
		expect(neighbours(trail1, 0).before).toBeNull();
		expect(neighbours(trail1, 11).after).toBeNull();
	});
});

describe('nodeForContext', () => {
	it('keeps the open note when it ends the jump', () => {
		expect(nodeForContext(trail1, 2, conversation)).toBeNull();
		expect(nodeForContext(trail1, 2, priorArt)).toBeNull();
	});
	it('keeps the trail note', () => {
		expect(nodeForContext(trail1, 2, trail1.path)).toBeNull();
	});
	it('opens the node before from elsewhere', () => {
		expect(nodeForContext(trail1, 5, conversation)?.index).toBe(2);
	});
	it('opens the first node for the intro, from further down the trail', () => {
		const from = trail1.nodes[3]?.target.resolvedPath ?? null;
		const node = nodeForContext(trail1, 0, from);
		expect(node?.index).toBe(0);
		// Once it's open, the walk stays on the intro.
		expect(positionForNote(trail1, node?.target.resolvedPath ?? '', 0)).toBe(0);
	});
});

describe('positionForNote', () => {
	it('picks the first occurrence when arriving from outside', () => {
		expect(positionForNote(trail2, bush, null)).toBe(blockOfNode(trail2, 0));
	});
	it('prefers the next node while walking', () => {
		expect(positionForNote(trail2, bush, blockOfNode(trail2, 5))).toBe(13);
	});
	it('keeps the current node', () => {
		expect(positionForNote(trail2, bush, 13)).toBe(13);
	});
	it('keeps a context-note while either end of its jump is open', () => {
		expect(positionForNote(trail1, conversation, 2)).toBe(2);
		expect(positionForNote(trail1, priorArt, 2)).toBe(2);
	});
	it('keeps the intro while the first node is open', () => {
		expect(positionForNote(trail1, conversation, 0)).toBe(0);
	});
	it('is null off the trail', () => {
		expect(positionForNote(trail1, 'notes/Zettelkasten.md', 2)).toBeNull();
	});
});

describe('clampStep', () => {
	it('pulls a stale step back onto the trail', () => {
		expect(clampStep(trail1, 40, false)).toBe(11);
		expect(clampStep(trail1, null, false)).toBeNull();
	});
	it('moves off a heading to the step before it', () => {
		expect(clampStep(trail2, 6, false)).toBe(5);
	});
	it('moves off the intro heading to the intro', () => {
		expect(clampStep(trail2, 1, false)).toBe(0);
	});
	it('moves to the node before a context-note in outline mode', () => {
		expect(clampStep(trail1, 5, true)).toBe(4);
		expect(clampStep(trail1, 0, true)).toBe(1);
	});
});

describe('stepCounter', () => {
	it('counts nodes', () => {
		expect(stepCounter(trail1, 3)).toBe('2/7');
		expect(stepCounter(trail1, null)).toBe('–/7');
	});
	it('shows the jump on a context-note', () => {
		expect(stepCounter(trail1, 2)).toBe('1→2/7');
		expect(stepCounter(trail1, 0)).toBe('→1/7');
		expect(stepCounter(trail1, 11)).toBe('7→/7');
	});
});

describe('dedent', () => {
	it('removes the shared indent only', () => {
		expect(dedent('\t- a\n\t\t- b')).toBe('- a\n\t- b');
	});
});
