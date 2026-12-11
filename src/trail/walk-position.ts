import type { Trail } from './types';
import { clampStep, neighbours, positionForNote } from './walk';

/** A trail, with whatever the caller keeps alongside it (the sidebar keeps the note's text). */
export interface HasTrail {
	trail: Trail;
}

/** The walk as last saved: the active trail, the step on it, and Show nodes only. */
export interface SavedWalk {
	trailPath: string | null;
	step: number | null;
	outline: boolean;
}

export interface WalkInputs<T extends HasTrail> {
	saved: SavedWalk;
	/** The open file's path, of any type, or null when nothing is open. */
	openPath: string | null;
	/** The saved active trail, read again; null if it's gone or no longer a trail. */
	savedTrail: T | null;
	/** The open note, if it's a trail. */
	own: T | null;
	/** The trails through the open note, by name. */
	through: T[];
}

export interface WalkPosition<T extends HasTrail> {
	active: T | null;
	/** The current step, as a block index, or null before the walk starts. */
	step: number | null;
	/** The open note isn't on the active trail, and there's a node to go back to. */
	offTrail: boolean;
	/** Trails in the dropdown: the active one, the open note if it's a trail, and the trails through it. */
	choices: T[];
	/** Trails through the open note, other than the active one. */
	others: T[];
}

/**
 * Where the walk is once a note is open or a trail has changed.
 *
 * The active trail stays while it exists, even when the open note is off it;
 * otherwise the open note picks one: itself if it's a trail, else the first
 * trail through it. The saved step is clamped onto the trail, then moved to
 * the open note's place on it ({@link positionForNote}). The trail note itself
 * never moves the walk. In the intro there's no node to have left, so nothing
 * is off trail there.
 */
export function resolveWalk<T extends HasTrail>(inputs: WalkInputs<T>): WalkPosition<T> {
	const { saved, openPath, own, through } = inputs;
	const active = inputs.savedTrail ?? own ?? through[0] ?? null;
	const trailPath = active?.trail.path ?? null;

	let step = active ? clampStep(active.trail, saved.step, saved.outline) : null;
	let offTrail = false;
	if (active && openPath !== null && openPath !== trailPath) {
		const position = positionForNote(active.trail, openPath, step);
		if (position === null) offTrail = step !== null && neighbours(active.trail, step).before !== null;
		else step = position;
	}

	return {
		active,
		step,
		offTrail,
		choices: uniqueTrails([active, own, ...through]),
		others: through.filter((t) => t.trail.path !== trailPath),
	};
}

/** The trails in order, each once, without the nulls. */
function uniqueTrails<T extends HasTrail>(trails: (T | null)[]): T[] {
	const seen = new Set<string>();
	return trails.filter((t): t is T => {
		if (!t || seen.has(t.trail.path)) return false;
		seen.add(t.trail.path);
		return true;
	});
}
