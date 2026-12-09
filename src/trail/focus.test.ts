import { describe, expect, it } from 'vitest';
import { focusDistances } from './focus';

describe('focusDistances', () => {
	it('counts drawn steps from the current one', () => {
		expect(focusDistances([0, 2, 3, 5], 3)).toEqual([2, 1, 0, 1]);
	});

	it('puts a hidden current step between the drawn steps around it', () => {
		expect(focusDistances([0, 2, 5, 6], 3)).toEqual([1.5, 0.5, 0.5, 1.5]);
	});

	it('handles a hidden current step before or after every drawn step', () => {
		expect(focusDistances([2, 3], 0)).toEqual([0.5, 1.5]);
		expect(focusDistances([2, 3], 9)).toEqual([1.5, 0.5]);
	});

	it('focuses nothing before the walk starts or when nothing is drawn', () => {
		expect(focusDistances([0, 1], null)).toBeNull();
		expect(focusDistances([], 2)).toBeNull();
	});
});
