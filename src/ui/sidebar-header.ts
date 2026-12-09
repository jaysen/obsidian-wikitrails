import { setIcon } from 'obsidian';
import { neighbours, stepAfter, stepCounter } from '../trail/walk';
import { DISPLAY_TOGGLE_CLASS } from './display-popover';
import type { LoadedTrail } from './vault-trails';

export interface SidebarHeaderOptions {
	active: LoadedTrail;
	/** Trails in the dropdown. */
	choices: LoadedTrail[];
	/** The current step, as a block index, or null before the walk starts. */
	step: number | null;
	/** Show nodes only. */
	outline: boolean;
	/** The open note isn't on the active trail. */
	offTrail: boolean;
	/** Whether there's a step to walk to, forward or back. */
	canWalk: (delta: 1 | -1) => boolean;
	onWalk: (delta: 1 | -1) => void;
	/** Walks to a step, as a block index. */
	onGoToStep: (step: number) => void;
	onSelectTrail: (path: string) => void;
	onPickTrail: () => void;
	onNewTrail: () => void;
	onToggleDisplay: (evt: MouseEvent) => void;
	onOpenTrailNote: (evt: MouseEvent) => void;
	onSetAllOpen: (open: boolean) => void;
	onToggleOutline: () => void;
}

/**
 * The fixed bar above the timeline: the trail dropdown, the step counter and
 * trail buttons, then the nav toolbar, then the off-trail line when it applies.
 */
export function renderSidebarHeader(el: HTMLElement, opts: SidebarHeaderOptions): void {
	const { active, step } = opts;
	const { trail } = active;
	const header = el.createDiv({ cls: 'wt-header' });

	const top = header.createDiv({ cls: 'wt-header-top' });
	const select = top.createEl('select', { cls: 'dropdown wt-trail-picker' });
	for (const choice of opts.choices) {
		const option = select.createEl('option', { text: choice.trail.name, value: choice.trail.path });
		option.selected = choice === active;
	}
	select.addEventListener('change', () => opts.onSelectTrail(select.value));

	top.createSpan({ cls: 'wt-count', text: stepCounter(trail, step) });
	iconButton(top, 'search', 'Open trail', () => opts.onPickTrail());
	iconButton(top, 'plus', 'New trail', () => opts.onNewTrail());
	iconButton(top, 'a-large-small', 'Display', (evt) => opts.onToggleDisplay(evt)).addClass(DISPLAY_TOGGLE_CLASS);

	// The nav toolbar: walk buttons filling the width, then edit, home and the view toggles.
	const nav = header.createDiv({ cls: 'wt-walk' });
	const steps = nav.createDiv({ cls: 'wt-walk-steps' });
	walkButton(steps, 'wt-prev', 'Previous', -1, opts);
	walkButton(steps, 'wt-next', 'Next', 1, opts);
	nav.createDiv({ cls: 'wt-walk-divider' });
	iconButton(nav, 'pencil', 'Open trail note', (evt) => opts.onOpenTrailNote(evt));
	const start = stepAfter(trail, null, opts.outline);
	const home = iconButton(nav, 'home', 'Go to the start', () => {
		if (start !== null) opts.onGoToStep(start);
	});
	home.disabled = start === null || start === step;
	iconButton(nav, 'chevrons-up-down', 'Expand all', () => opts.onSetAllOpen(true));
	iconButton(nav, 'chevrons-down-up', 'Collapse all', () => opts.onSetAllOpen(false));
	const outline = iconButton(nav, 'list', opts.outline ? 'Show context-notes' : 'Show nodes only', () =>
		opts.onToggleOutline(),
	);
	outline.addClass('wt-outline-toggle');
	outline.toggleClass('is-active', opts.outline);

	const left = step === null ? null : neighbours(trail, step).before;
	if (opts.offTrail && step !== null && left) {
		const off = header.createDiv({ cls: 'wt-off-trail' });
		off.createSpan({ text: 'Off trail · ' });
		off.createEl('a', { text: `back to ${left.index + 1} ${left.target.label}` }).addEventListener('click', () =>
			opts.onGoToStep(step),
		);
	}
}

/** A walk button: the arrow sits on the side it walks towards. */
function walkButton(row: HTMLElement, cls: string, text: string, delta: 1 | -1, opts: SidebarHeaderOptions): void {
	// The label hides when the toolbar is narrow (styles.css), so the button keeps its name for screen readers.
	const button = row.createEl('button', { cls: `wt-walk-button ${cls}`, attr: { 'aria-label': text } });
	const arrow = () => setIcon(button.createSpan({ cls: 'wt-walk-icon' }), delta < 0 ? 'arrow-left' : 'arrow-right');
	if (delta < 0) arrow();
	button.createSpan({ cls: 'wt-walk-label', text });
	if (delta > 0) arrow();
	button.disabled = !opts.canWalk(delta);
	button.addEventListener('click', () => opts.onWalk(delta));
}

function iconButton(parent: HTMLElement, icon: string, label: string, onClick: (evt: MouseEvent) => void): HTMLButtonElement {
	const button = parent.createEl('button', { cls: 'clickable-icon', attr: { 'aria-label': label } });
	setIcon(button, icon);
	button.addEventListener('click', onClick);
	return button;
}
