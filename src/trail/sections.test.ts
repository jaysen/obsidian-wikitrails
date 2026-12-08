import { describe, expect, it } from 'vitest';
import { extractTrail } from './extract';
import { nodesInSection, sectionEnd, sectionsContaining } from './sections';
import { fakeCache } from './testing/fake-cache';
import { loadTestTrail } from './testing/test-vault';

// Trail 2 blocks: 0 intro, 1 ## Ideas, 2-5 Ideas body, 6 ## Systems, 7-… Systems body
const trail2 = loadTestTrail('trails/Hypertext history (draft).md').trail;

describe('sections', () => {
	it('ends a section at the next heading of the same level', () => {
		expect(trail2.blocks[1]?.kind).toBe('heading');
		expect(sectionEnd(trail2, 1)).toBe(6);
		expect(trail2.blocks[6]?.kind).toBe('heading');
	});

	it('runs the last section to the end of the trail', () => {
		expect(sectionEnd(trail2, 6)).toBe(trail2.blocks.length);
	});

	it('counts the nodes in a section', () => {
		expect(nodesInSection(trail2, 1)).toBe(3);
		expect(nodesInSection(trail2, 6)).toBe(6);
	});

	it('nests a lower-level heading inside a higher one', () => {
		const text = '## A\n\n- [[X]]\n\n### B\n\n- [[Y]]\n\n## C\n\n- [[Z]]\n';
		const trail = extractTrail('t.md', text, fakeCache(text), () => null);
		// blocks: 0 ## A, 1 X, 2 ### B, 3 Y, 4 ## C, 5 Z
		expect(sectionEnd(trail, 0)).toBe(4);
		expect(sectionEnd(trail, 2)).toBe(4);
		expect(sectionsContaining(trail, 3)).toEqual([0, 4]);
		expect(sectionsContaining(trail, 5)).toEqual([8]);
	});
});
