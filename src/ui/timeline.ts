import { App, Component, MarkdownRenderer, setIcon } from 'obsidian';
import { childrenMarkdown, headMarkdown } from '../trail/block-markdown';
import type { ContextBlock, HeadingBlock, NodeBlock, Span } from '../trail/types';
import { nodesInSection, sectionEnd } from '../trail/sections';
import { transitionRange } from '../trail/walk';
import type { LoadedTrail } from './vault-trails';

export type TextSize = 'small' | 'medium' | 'large';

/** A context-note longer than this gets a toggle even with no nested bullets, since it's cut to one line. */
const LONG_HEAD = 60;

export interface TimelineOptions {
	app: App;
	/** Owns the rendered Markdown; unloaded on the next render. */
	component: Component;
	loaded: LoadedTrail;
	/** The current node, or null before the first node. */
	nodeIndex: number | null;
	/** Hide context-notes: the plain node list. */
	outline: boolean;
	/** Text size presets for nodes, node-context and context-notes. */
	nodeSize: TextSize;
	nodeContextSize: TextSize;
	contextSize: TextSize;
	/** Start lines of the blocks the reader has expanded. */
	expanded: ReadonlySet<number>;
	/** Start lines of the headings whose sections the reader has collapsed. */
	collapsed: ReadonlySet<number>;
	onOpenNode: (index: number) => void;
	onToggle: (line: number) => void;
	onToggleSection: (line: number) => void;
	/** Opens the trail note with this stretch of it selected, for editing. */
	onEditSpan: (span: Span, evt: MouseEvent) => void;
}

/**
 * Renders the trail body in order: nodes, context-notes and section dividers,
 * with the transition into the current node highlighted in place.
 * Returns the first element of the transition, to scroll to.
 */
export function renderTimeline(parent: HTMLElement, opts: TimelineOptions): HTMLElement | null {
	const { trail } = opts.loaded;
	const list = parent.createDiv({
		cls: [
			'wt-timeline',
			`wt-nodes-${opts.nodeSize}`,
			`wt-node-context-${opts.nodeContextSize}`,
			`wt-context-${opts.contextSize}`,
		],
	});
	const range = transitionRange(trail, opts.nodeIndex);
	let transitionStart: HTMLElement | null = null;
	/** Blocks before this index are inside a collapsed section. */
	let hiddenUntil = -1;

	trail.blocks.forEach((block, i) => {
		if (i < hiddenUntil) return;
		const inTransition = range !== null && i >= range.from && i <= range.to;
		if (opts.outline && block.kind === 'context') return;

		if (block.kind === 'heading' && opts.collapsed.has(block.span.line)) hiddenUntil = sectionEnd(trail, i);
		const row =
			block.kind === 'heading'
				? renderHeading(list, block, i, opts)
				: block.kind === 'node'
					? renderNode(list, block, inTransition, opts)
					: renderContext(list, block, inTransition, opts);
		if (inTransition) {
			row.addClass('is-transition');
			transitionStart ??= row;
		}
	});

	if (trail.blocks.length === 0) list.createDiv({ cls: 'wt-empty', text: 'This trail is empty.' });
	return transitionStart;
}

/** A thin divider that collapses its section; collapsed, it says how many nodes it hides. */
function renderHeading(list: HTMLElement, block: HeadingBlock, index: number, opts: TimelineOptions): HTMLElement {
	const collapsed = opts.collapsed.has(block.span.line);
	const divider = list.createDiv({
		cls: 'wt-divider',
		attr: { role: 'button', tabindex: '0', 'aria-expanded': String(!collapsed) },
	});
	divider.toggleClass('is-collapsed', collapsed);
	divider.addClass(`wt-divider-h${block.level}`);
	setIcon(divider.createSpan({ cls: 'wt-divider-icon' }), collapsed ? 'chevron-right' : 'chevron-down');
	divider.createSpan({ cls: 'wt-divider-text', text: block.text });
	if (collapsed) {
		const count = nodesInSection(opts.loaded.trail, index);
		divider.createSpan({ cls: 'wt-divider-count', text: count === 1 ? '1 node' : `${count} nodes` });
	}

	const toggle = () => opts.onToggleSection(block.span.line);
	divider.addEventListener('click', toggle);
	divider.addEventListener('keydown', (evt) => {
		if (evt.key === 'Enter' || evt.key === ' ') {
			evt.preventDefault();
			toggle();
		}
	});
	return divider;
}

function renderNode(list: HTMLElement, block: NodeBlock, inTransition: boolean, opts: TimelineOptions): HTMLElement {
	const { text, trail } = opts.loaded;
	const isCurrent = block.index === opts.nodeIndex;
	const row = list.createDiv({ cls: 'wt-row wt-node' });
	row.toggleClass('is-current', isCurrent);
	row.toggleClass('is-unresolved', block.target.resolvedPath === null);

	const line = row.createDiv({ cls: 'wt-line' });
	// The badge and the label both walk to the node.
	const badge = line.createSpan({
		cls: 'wt-num',
		text: String(block.index + 1),
		attr: { role: 'button', 'aria-label': `Go to node ${block.index + 1}` },
	});
	const label = line.createEl('a', { cls: 'wt-node-label', text: block.target.label });
	label.dataset.href = block.target.resolvedPath ?? block.target.linkpath;
	label.dataset.sourcePath = trail.path;
	for (const target of [badge, label]) {
		target.addEventListener('click', (evt) => {
			evt.preventDefault();
			evt.stopPropagation();
			opts.onOpenNode(block.index);
		});
	}

	const head = headMarkdown(text, block);
	const children = childrenMarkdown(text, block);
	if (head === null && children === null) return row;

	// Inside the transition the node-context is always shown, so no toggle there.
	const expanded = inTransition || opts.expanded.has(block.span.line);
	if (!inTransition) addToggle(line, expanded, () => opts.onToggle(block.span.line));
	if (expanded) {
		const body = row.createDiv({ cls: 'wt-body' });
		if (head !== null) renderMarkdown(body.createDiv({ cls: 'wt-head' }), head, opts);
		if (children !== null) renderMarkdown(body.createDiv({ cls: 'wt-children' }), children, opts);
	}
	return row;
}

function renderContext(list: HTMLElement, block: ContextBlock, inTransition: boolean, opts: TimelineOptions): HTMLElement {
	const { text } = opts.loaded;
	const row = list.createDiv({ cls: 'wt-row wt-context' });
	const line = row.createDiv({ cls: 'wt-line' });
	const dot = line.createSpan({ cls: 'wt-dot', text: '·', attr: { role: 'button', 'aria-label': 'Edit in trail note' } });
	dot.addEventListener('click', (evt) => {
		evt.stopPropagation();
		opts.onEditSpan(block.span, evt);
	});

	const head = headMarkdown(text, block);
	const children = childrenMarkdown(text, block);
	const expanded = inTransition || opts.expanded.has(block.span.line);

	const headEl = line.createDiv({ cls: 'wt-head' });
	headEl.toggleClass('is-clamped', !expanded);
	if (head !== null) renderMarkdown(headEl, head, opts);

	const canExpand = children !== null || (head?.length ?? 0) > LONG_HEAD;
	if (canExpand && !inTransition) addToggle(line, expanded, () => opts.onToggle(block.span.line));
	if (expanded && children !== null) renderMarkdown(row.createDiv({ cls: 'wt-children' }), children, opts);
	return row;
}

function addToggle(line: HTMLElement, expanded: boolean, onToggle: () => void): void {
	const button = line.createEl('button', {
		cls: 'clickable-icon wt-toggle',
		attr: { 'aria-label': expanded ? 'Collapse' : 'Expand' },
	});
	setIcon(button, expanded ? 'chevron-down' : 'chevron-right');
	button.addEventListener('click', (evt) => {
		evt.stopPropagation();
		onToggle();
	});
}

function renderMarkdown(el: HTMLElement, markdown: string, opts: TimelineOptions): void {
	void MarkdownRenderer.render(opts.app, markdown, el, opts.loaded.trail.path, opts.component);
}

