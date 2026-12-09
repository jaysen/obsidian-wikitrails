import { describe, expect, it } from 'vitest';
import { loadTestTrail } from './testing/test-vault';
import { resolveWalk, SavedWalk, WalkInputs } from './walk-position';
import type { HasTrail } from './walk-position';

// trail 1 blocks: 0 intro, 1 n0 conversation, 2 ctx, 3 n1 PriorArt, 4 n2 Bush, 5 ctx, 6 n3, …, 11 outro
const trail1: HasTrail = loadTestTrail('trails/How wiki trails came together.md');
// trail 2 has Bush twice: n0 at block 2, n6 at block 13
const trail2: HasTrail = loadTestTrail('trails/Hypertext history (draft).md');
const bush = 'notes/As We May Think.md';
const conversation = 'notes/conversation-trails.md';
const offTrailNote = 'notes/Zettelkasten.md';

const saved = (trailPath: string | null, step: number | null, outline = false): SavedWalk => ({ trailPath, step, outline });
const walk = (inputs: Partial<WalkInputs<HasTrail>> & { saved: SavedWalk }) =>
	resolveWalk<HasTrail>({ openPath: null, savedTrail: null, own: null, through: [], ...inputs });

describe('resolveWalk', () => {
	it('starts on the first trail through the open note, at its node', () => {
		const result = walk({ saved: saved(null, null), openPath: bush, through: [trail2, trail1] });
		expect(result.active).toBe(trail2);
		expect(result.step).toBe(2);
		expect(result.offTrail).toBe(false);
	});

	it('starts on the open note when it is a trail, before the first step', () => {
		const result = walk({ saved: saved(null, null), openPath: trail1.trail.path, own: trail1 });
		expect(result.active).toBe(trail1);
		expect(result.step).toBeNull();
	});

	it('keeps the saved trail over the trails through the open note', () => {
		const result = walk({ saved: saved(trail1.trail.path, 3), openPath: bush, savedTrail: trail1, through: [trail2, trail1] });
		expect(result.active).toBe(trail1);
		expect(result.step).toBe(4);
	});

	it('keeps the step and says off trail when the open note is not on the trail', () => {
		const result = walk({ saved: saved(trail1.trail.path, 4), openPath: offTrailNote, savedTrail: trail1 });
		expect(result.step).toBe(4);
		expect(result.offTrail).toBe(true);
	});

	it('is never off trail in the intro', () => {
		const result = walk({ saved: saved(trail1.trail.path, 0), openPath: offTrailNote, savedTrail: trail1 });
		expect(result.offTrail).toBe(false);
	});

	it('keeps the position while the trail note itself is open', () => {
		const result = walk({ saved: saved(trail1.trail.path, 5), openPath: trail1.trail.path, savedTrail: trail1, own: trail1 });
		expect(result.step).toBe(5);
		expect(result.offTrail).toBe(false);
	});

	it('keeps a context-note while either end of its jump is open', () => {
		const result = walk({ saved: saved(trail1.trail.path, 2), openPath: conversation, savedTrail: trail1, through: [trail1] });
		expect(result.step).toBe(2);
	});

	it('moves a context-note step to its node with Show nodes only on', () => {
		const result = walk({ saved: saved(trail1.trail.path, 5, true), savedTrail: trail1 });
		expect(result.step).toBe(4);
	});

	it('falls back to the open note when the saved trail is gone', () => {
		const result = walk({ saved: saved('trails/Deleted.md', 3), openPath: bush, through: [trail1] });
		expect(result.active).toBe(trail1);
		expect(result.step).toBe(4);
	});

	it('has no active trail when nothing points to one', () => {
		const result = walk({ saved: saved(null, null), openPath: offTrailNote });
		expect(result).toEqual({ active: null, step: null, offTrail: false, choices: [], others: [] });
	});

	it('lists each trail once in the dropdown, and the others without the active one', () => {
		const result = walk({ saved: saved(trail1.trail.path, 4), openPath: bush, savedTrail: trail1, through: [trail2, trail1] });
		expect(result.choices).toEqual([trail1, trail2]);
		expect(result.others).toEqual([trail2]);
	});
});
