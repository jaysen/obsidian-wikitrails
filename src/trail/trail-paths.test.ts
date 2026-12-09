import { describe, expect, it } from 'vitest';
import { movedPaths, pathsUnder } from './trail-paths';

const tracked = ['Trails/A.md', 'Trails/Old/B.md', 'Trails2/C.md', 'D.md'];

describe('pathsUnder', () => {
	it('finds a file itself', () => {
		expect(pathsUnder(tracked, 'D.md')).toEqual(['D.md']);
	});

	it('finds everything inside a folder, at any depth', () => {
		expect(pathsUnder(tracked, 'Trails')).toEqual(['Trails/A.md', 'Trails/Old/B.md']);
	});

	it('ignores a folder that only shares the start of the name', () => {
		expect(pathsUnder(tracked, 'Trails2')).toEqual(['Trails2/C.md']);
	});
});

describe('movedPaths', () => {
	it('moves a renamed file', () => {
		expect(movedPaths(tracked, 'D.md', 'Notes/D.md')).toEqual([{ from: 'D.md', to: 'Notes/D.md' }]);
	});

	it('moves everything inside a renamed folder', () => {
		expect(movedPaths(tracked, 'Trails', 'Paths')).toEqual([
			{ from: 'Trails/A.md', to: 'Paths/A.md' },
			{ from: 'Trails/Old/B.md', to: 'Paths/Old/B.md' },
		]);
	});

	it('moves nothing when the rename touches no tracked path', () => {
		expect(movedPaths(tracked, 'Other.md', 'New.md')).toEqual([]);
	});
});
