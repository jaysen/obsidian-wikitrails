import { describe, expect, it } from 'vitest';
import { newTrailText, untitledTrailName } from './new-trail';

describe('newTrailText', () => {
	it('writes the front matter, then an empty bullet', () => {
		expect(newTrailText('7a2e', '2026-12-08')).toBe(
			'---\ntype: trail\nid: 7a2e\ndate: 2026-12-08\nstatus: draft\n---\n- ',
		);
	});
});

describe('untitledTrailName', () => {
	it('uses the plain name when it is free', () => {
		expect(untitledTrailName(() => false)).toBe('Untitled trail');
	});

	it('numbers the name past the ones taken', () => {
		const taken = new Set(['Untitled trail', 'Untitled trail 1']);
		expect(untitledTrailName((name) => taken.has(name))).toBe('Untitled trail 2');
	});
});
