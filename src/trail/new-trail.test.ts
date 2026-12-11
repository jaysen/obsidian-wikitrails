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
		expect(untitledTrailName(['Other.md'])).toBe('Untitled trail');
	});

	it('numbers the name past the ones taken', () => {
		expect(untitledTrailName(['Untitled trail.md', 'Untitled trail 1.md'])).toBe('Untitled trail 2');
	});

	it('ignores case, so it never clashes on a case-insensitive file system', () => {
		expect(untitledTrailName(['untitled trail.md'])).toBe('Untitled trail 1');
	});

	it('only counts Markdown files: a folder or a PDF of that name is no clash', () => {
		expect(untitledTrailName(['Untitled trail', 'Untitled trail.pdf'])).toBe('Untitled trail');
	});
});
