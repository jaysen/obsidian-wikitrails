import { App, Component, MarkdownRenderer, setIcon } from 'obsidian';
import { childrenMarkdown, headMarkdown } from '../core/block-markdown';
import { focusDistances } from '../core/focus';
import type { DisplaySettings } from '../settings';
import type { ContextBlock, HeadingBlock, NodeBlock, Span } from '../core/types';
import { nodesInSection, sectionEnd } from '../core/sections';
import type { LoadedTrail } from '../vault/vault-trails';


/** A context-note longer than this gets a toggle even with no nested bullets, since it's cut to one line. */
const LONG_HEAD = 60;

export interface TimelineOptions {
	app: App;
	/** Owns the rendered Markdown; unloaded on the next render. */
	component: Component;
	loaded: LoadedTrail;
	/** The current step, as a block index, or null before the walk starts. */
	step: number | null;
	/** Hide context-notes: the plain node list. */
	outline: boolean;
	/** Text sizes, style and focus. */
	display: DisplaySettings;
	/** Start lines of the blocks the reader has expanded. */
	expanded: ReadonlySet<number>;
	/** Start lines of the headings whose sections the reader has collapsed. */
	collapsed: ReadonlySet<number>;
	onOpenNode: (index: number) => void;
	/** Walks to a context-note, by block index. */
	onStep: (blockIndex: number) => void;
	onToggle: (line: number) => void;
	onToggleSection: (line: number) => void;
	/** Opens the trail note with this stretch of it selected, for editing. */
	onEditSpan: (span: Span, evt: MouseEvent) => void;
}

export interface RenderedTimeline {
	/** The current step's row, to scroll to, or null if it isn't drawn. */
	current: HTMLElement | null;
	/** Settles once every block's Markdown has rendered, when the rows have their full height. */
	rendered: Promise<void>;
}

/** The options, plus the Markdown renders still running. */
type RenderOptions = TimelineOptions & { pending: Promise<void>[] };

/**
 * Renders the trail body in order: nodes, context-notes and section dividers,
 * with the current step highlighted in place.
 */
export function renderTimeline(parent: HTMLElement, timelineOptions: TimelineOptions): RenderedTimeline {
	const opts: RenderOptions = { ...timelineOptions, pending: [] };
	const { trail } = opts.loaded;
	const { display } = opts;
	const list = parent.createDiv({
		cls: [
			'wt-timeline',
			`wt-nodes-${display.nodeSize}`,
			`wt-node-context-${display.nodeContextSize}`,
			`wt-context-${display.contextSize}`,
			`wt-style-${display.style}`,
		],
	});
	list.toggleClass('wt-focus', display.focus);
	let currentRow: HTMLElement | null = null;
	/** The step rows drawn, in order, and their block indexes, to measure each one's distance from the current step. */
	const stepRows: HTMLElement[] = [];
	const stepBlocks: number[] = [];
	/** Blocks before this index are inside a collapsed section. */
	let hiddenUntil = -1;

	trail.blocks.forEach((block, i) => {
		if (i < hiddenUntil) return;
		const isCurrent = i === opts.step;
		if (opts.outline && block.kind === 'context') return;

		if (block.kind === 'heading' && opts.collapsed.has(block.span.line)) hiddenUntil = sectionEnd(trail, i);
		const row =
			block.kind === 'heading'
				? renderHeading(list, block, i, opts)
				: block.kind === 'node'
					? renderNode(list, block, isCurrent, opts)
					: renderContext(list, block, i, isCurrent, opts);
		if (block.kind !== 'heading') {
			stepRows.push(row);
			stepBlocks.push(i);
		}
		if (isCurrent) {
			row.addClass('is-current');
			currentRow = row;
		}
	});

	// Each step's distance from the current one, in drawn steps; focus sizes rows by it.
	// A hidden current step still focuses the drawn steps around it.
	const distances = focusDistances(stepBlocks, opts.step);
	list.toggleClass('has-current', distances !== null);
	distances?.forEach((distance, i) => stepRows[i]?.setCssProps({ '--wt-distance': String(distance) }));

	if (trail.blocks.length === 0) list.createDiv({ cls: 'wt-empty', text: 'This trail is empty.' });
	return { current: currentRow, rendered: Promise.allSettled(opts.pending).then(() => undefined) };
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

function renderNode(list: HTMLElement, block: NodeBlock, isCurrent: boolean, opts: RenderOptions): HTMLElement {
	const { text, trail } = opts.loaded;
	const row = list.createDiv({ cls: 'wt-row wt-node' });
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
	walkOnClick(row, () => opts.onOpenNode(block.index));

	const head = headMarkdown(text, block);
	const children = childrenMarkdown(text, block);
	if (head === null && children === null) return row;

	// The current step is always shown in full, so no toggle there.
	const expanded = isCurrent || opts.expanded.has(block.span.line);
	if (!isCurrent) addToggle(line, expanded, () => opts.onToggle(block.span.line));
	if (expanded) {
		const body = row.createDiv({ cls: 'wt-body' });
		if (head !== null) renderMarkdown(body.createDiv({ cls: 'wt-head' }), head, opts);
		if (children !== null) renderMarkdown(body.createDiv({ cls: 'wt-children' }), children, opts);
	}
	return row;
}

function renderContext(
	list: HTMLElement,
	block: ContextBlock,
	blockIndex: number,
	isCurrent: boolean,
	opts: RenderOptions,
): HTMLElement {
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
	const expanded = isCurrent || opts.expanded.has(block.span.line);
	walkOnClick(row, () => opts.onStep(blockIndex));

	const headEl = line.createDiv({ cls: 'wt-head' });
	headEl.toggleClass('is-clamped', !expanded);
	if (head !== null) renderMarkdown(headEl, head, opts);

	const canExpand = children !== null || (head?.length ?? 0) > LONG_HEAD;
	if (canExpand && !isCurrent) addToggle(line, expanded, () => opts.onToggle(block.span.line));
	if (expanded && children !== null) renderMarkdown(row.createDiv({ cls: 'wt-children' }), children, opts);
	return row;
}

/**
 * Clicking anywhere in a step's row walks to it, the same for nodes and context-notes.
 * Links inside open their own note instead, and a click that ends a text selection does nothing,
 * so text can be copied without moving the walk.
 */
function walkOnClick(row: HTMLElement, walk: () => void): void {
	row.addEventListener('click', (evt) => {
		if ((evt.target as HTMLElement).closest('a')) return;
		if (!(activeWindow.getSelection()?.isCollapsed ?? true)) return;
		walk();
	});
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

function renderMarkdown(el: HTMLElement, markdown: string, opts: RenderOptions): void {
	opts.pending.push(MarkdownRenderer.render(opts.app, markdown, el, opts.loaded.trail.path, opts.component));
}

