/**
 * Focus sizing: how far each drawn step is from the current step, counted in drawn steps.
 *
 * `drawn` is the block index of each step row in the timeline, in order. When the
 * current step is drawn its distance is 0 and its neighbours' 1. When it's hidden
 * (a collapsed section, or a context-note under Show nodes only), it sits between
 * two drawn steps, so they're each half a step away. Returns null when there's no
 * current step or nothing is drawn: then nothing is focused.
 */
export function focusDistances(drawn: readonly number[], current: number | null): number[] | null {
	if (current === null || drawn.length === 0) return null;
	const before = drawn.filter((block) => block < current).length;
	const at = drawn[before] === current ? before : before - 0.5;
	return drawn.map((_, i) => Math.abs(i - at));
}
