import { Component, debounce, ItemView, Keymap, MarkdownView, Menu, setIcon, ViewStateResult, WorkspaceLeaf } from 'obsidian';
import { childrenMarkdown, headMarkdown } from '../trail/block-markdown';
import type { NodeBlock, Span, TrailBlock } from '../trail/types';
import { sectionsContaining } from '../trail/sections';
import {
	blockOfNode,
	clampStep,
	neighbours,
	nodesTargeting,
	positionForNote,
	stepAfter,
	stepBefore,
	stepCounter,
} from '../trail/walk';
import { renderTimeline, TextSize } from './timeline';
import { isTrailFile, LoadedTrail, loadTrail, loadTrailAt, trailsThrough } from './vault-trails';

export const VIEW_TYPE_TRAIL_SIDEBAR = 'wiki-trails-sidebar';

/** What the sidebar keeps across restarts, through Obsidian's saved layout. */
interface WalkState {
	/** The trail picked in the dropdown. */
	trailPath: string | null;
	/** The walk position: a step, as a block index. An index, not a note, so a repeated note is unambiguous. */
	step: number | null;
	/** Hide context-notes and show only the nodes. The walk then steps through nodes only. */
	outline: boolean;
	nodeSize: TextSize;
	nodeContextSize: TextSize;
	contextSize: TextSize;
}

type SizeKey = 'nodeSize' | 'nodeContextSize' | 'contextSize';

const TEXT_SIZES: { size: TextSize; label: string }[] = [
	{ size: 'small', label: 'Small' },
	{ size: 'medium', label: 'Medium' },
	{ size: 'large', label: 'Large' },
];

function textSize(value: unknown): TextSize {
	return TEXT_SIZES.some((t) => t.size === value) ? (value as TextSize) : 'medium';
}

/**
 * The trail sidebar (docs/sidebar-design-2.md): walk buttons, the active
 * trail's timeline, and one line for each other trail through the open note.
 */
export class TrailSidebarView extends ItemView {
	private walk: WalkState = { trailPath: null, step: null, outline: false, nodeSize: 'medium', nodeContextSize: 'medium', contextSize: 'medium' };
	private expanded = new Set<number>();
	/** Start lines of collapsed section headings. Like `expanded`, kept per trail and not saved. */
	private collapsed = new Set<number>();
	/** The trail and step last drawn, to tell when the walk has arrived somewhere new. */
	private shownAt = '';
	private active: LoadedTrail | null = null;
	/** Trails in the dropdown: the active one, the open note if it's a trail, and the trails through the open note. */
	private choices: LoadedTrail[] = [];
	/** Trails through the open note, other than the active one. */
	private others: LoadedTrail[] = [];
	private offTrail = false;
	private renderScope: Component | null = null;
	private refreshToken = 0;
	private readonly requestRefresh = debounce(() => void this.refresh(false), 200, true);

	constructor(leaf: WorkspaceLeaf) {
		super(leaf);
	}

	getViewType(): string {
		return VIEW_TYPE_TRAIL_SIDEBAR;
	}

	getDisplayText(): string {
		return 'Wiki trails';
	}

	getIcon(): string {
		return 'route';
	}

	async onOpen(): Promise<void> {
		this.contentEl.addClass('wt-sidebar');
		const { workspace, metadataCache, vault } = this.app;

		this.registerEvent(workspace.on('file-open', () => void this.refresh(true)));
		this.registerEvent(
			metadataCache.on('changed', (file) => {
				if (file.path === this.walk.trailPath || isTrailFile(this.app, file)) this.requestRefresh();
			}),
		);
		this.registerEvent(
			vault.on('rename', (file, oldPath) => {
				if (oldPath === this.walk.trailPath) this.walk.trailPath = file.path;
				this.requestRefresh();
			}),
		);
		this.registerEvent(
			vault.on('delete', (file) => {
				if (file.path === this.walk.trailPath) this.walk = { ...this.walk, trailPath: null, step: null };
				this.requestRefresh();
			}),
		);
		this.registerDomEvent(this.contentEl, 'click', (evt) => this.onLinkClick(evt));
		this.registerDomEvent(this.contentEl, 'mouseover', (evt) => this.onLinkHover(evt));

		workspace.onLayoutReady(() => void this.refresh(true));
	}

	async onClose(): Promise<void> {
		this.renderScope?.unload();
	}

	getState(): Record<string, unknown> {
		return { ...super.getState(), ...this.walk };
	}

	async setState(state: unknown, result: ViewStateResult): Promise<void> {
		const s = (state ?? {}) as Partial<WalkState>;
		this.walk = {
			trailPath: typeof s.trailPath === 'string' ? s.trailPath : null,
			step: typeof s.step === 'number' ? s.step : null,
			outline: s.outline === true,
			nodeSize: textSize(s.nodeSize),
			nodeContextSize: textSize(s.nodeContextSize),
			contextSize: textSize(s.contextSize),
		};
		await super.setState(state, result);
		await this.refresh(true);
	}

	/** Walks one step forward or back. Returns false when there's nowhere to go. */
	walkBy(delta: 1 | -1): boolean {
		const target = this.neighbourStep(delta);
		if (!this.active || target === null) return false;
		void this.goToStep(this.active, target);
		return true;
	}

	private neighbourStep(delta: 1 | -1): number | null {
		if (!this.active) return null;
		const { step, outline } = this.walk;
		return delta > 0 ? stepAfter(this.active.trail, step, outline) : stepBefore(this.active.trail, step, outline);
	}

	/** Re-reads the trails and works out where the walk is, then redraws. */
	private async refresh(scroll: boolean): Promise<void> {
		const token = ++this.refreshToken;
		const note = this.app.workspace.getActiveFile();
		const notePath = note?.extension === 'md' ? note.path : null;

		const through = note ? await trailsThrough(this.app, note) : [];
		const own = note && isTrailFile(this.app, note) ? await loadTrail(this.app, note) : null;

		// Keep the active trail while it exists, even off it; otherwise start one from the open note.
		let active = this.walk.trailPath ? await this.findLoaded(this.walk.trailPath, [own, ...through]) : null;
		active ??= own ?? through[0] ?? null;
		if (token !== this.refreshToken) return;

		const trailPath = active?.trail.path ?? null;
		let step = active ? clampStep(active.trail, this.walk.step, this.walk.outline) : null;
		this.offTrail = false;
		if (active && notePath !== null && notePath !== active.trail.path) {
			const position = positionForNote(active.trail, notePath, step);
			// In the intro there's no node to have left, so no note is off trail.
			if (position === null) this.offTrail = step !== null && neighbours(active.trail, step).before !== null;
			else step = position;
		}

		const trailChanged = trailPath !== this.walk.trailPath;
		const moved = trailChanged || step !== this.walk.step;
		if (trailChanged) this.resetBlockState();
		this.walk = { ...this.walk, trailPath, step };
		if (moved) this.app.workspace.requestSaveLayout();
		// The walk never disappears into a collapsed section: arriving opens it.
		const at = `${trailPath ?? ''}#${step ?? ''}`;
		const arrived = at !== this.shownAt;
		this.shownAt = at;
		if (active && arrived && step !== null) {
			for (const line of sectionsContaining(active.trail, step)) this.collapsed.delete(line);
		}

		this.active = active;
		this.choices = uniqueTrails([active, own, ...through]);
		this.others = through.filter((t) => t.trail.path !== trailPath);
		this.render(scroll || moved);
	}

	private async findLoaded(path: string, loaded: (LoadedTrail | null)[]): Promise<LoadedTrail | null> {
		return loaded.find((t) => t?.trail.path === path) ?? (await loadTrailAt(this.app, path));
	}

	private render(scrollToCurrent: boolean): void {
		const el = this.contentEl;
		// Only the body scrolls; the header is a fixed bar above it.
		const scrollTop = el.querySelector('.wt-scroll')?.scrollTop ?? 0;
		if (this.renderScope) this.removeChild(this.renderScope);
		this.renderScope = this.addChild(new Component());
		el.empty();

		const active = this.active;
		if (!active) {
			el.createDiv({ cls: 'wt-empty', text: 'Open a note on a trail, or a trail note, to walk it.' });
			return;
		}

		this.renderHeader(el, active);
		const body = el.createDiv({ cls: 'wt-scroll' });
		const current = renderTimeline(body, {
			app: this.app,
			component: this.renderScope,
			loaded: active,
			step: this.walk.step,
			outline: this.walk.outline,
			nodeSize: this.walk.nodeSize,
			nodeContextSize: this.walk.nodeContextSize,
			contextSize: this.walk.contextSize,
			expanded: this.expanded,
			collapsed: this.collapsed,
			onOpenNode: (i) => void this.openNode(active, i),
			onStep: (i) => void this.goToStep(active, i),
			onToggle: (line) => this.toggle(this.expanded, line),
			onToggleSection: (line) => this.toggle(this.collapsed, line),
			onEditSpan: (span, evt) => void this.editSpan(active, span, evt),
		});
		this.renderCrossroads(body);

		if (scrollToCurrent && current) current.scrollIntoView({ block: 'nearest' });
		else body.scrollTop = scrollTop;
	}

	private renderHeader(el: HTMLElement, active: LoadedTrail): void {
		const { trail } = active;
		const { step } = this.walk;
		const header = el.createDiv({ cls: 'wt-header' });

		const top = header.createDiv({ cls: 'wt-header-top' });
		const select = top.createEl('select', { cls: 'dropdown wt-trail-picker' });
		for (const choice of this.choices) {
			const option = select.createEl('option', { text: choice.trail.name, value: choice.trail.path });
			option.selected = choice === active;
		}
		select.addEventListener('change', () => this.selectTrail(select.value));

		top.createSpan({
			cls: 'wt-count',
			text: stepCounter(trail, step),
		});
		this.iconButton(top, 'pencil', 'Open trail note', (evt) => void this.openTrailNote(active, evt));
		this.iconButton(top, 'a-large-small', 'Text size', (evt) => this.showTextSizeMenu(evt));
		this.iconButton(top, 'chevrons-up-down', 'Expand all', () => this.setAllOpen(active, true));
		this.iconButton(top, 'chevrons-down-up', 'Collapse all', () => this.setAllOpen(active, false));
		const outline = top.createEl('button', {
			cls: 'clickable-icon wt-outline-toggle',
			attr: { 'aria-label': this.walk.outline ? 'Show context-notes' : 'Show nodes only' },
		});
		outline.toggleClass('is-active', this.walk.outline);
		setIcon(outline, 'list');
		outline.addEventListener('click', () => {
			this.walk.outline = !this.walk.outline;
			this.app.workspace.requestSaveLayout();
			// Refresh, not just render: a context-note step that's now hidden moves to its node.
			void this.refresh(false);
		});

		const walkRow = header.createDiv({ cls: 'wt-walk' });
		const label = (target: number | null) => {
			const block = target === null ? undefined : trail.blocks[target];
			return block ? stepLabel(active.text, block) : null;
		};
		this.walkButton(walkRow, 'wt-prev', label(this.neighbourStep(-1)), '◀ ', '', () => this.walkBy(-1));
		this.walkButton(walkRow, 'wt-next', label(this.neighbourStep(1)), '', ' ▶', () => this.walkBy(1));

		const left = step === null ? null : neighbours(trail, step).before;
		if (this.offTrail && step !== null && left) {
			const off = header.createDiv({ cls: 'wt-off-trail' });
			off.createSpan({ text: 'Off trail · ' });
			off.createEl('a', { text: `back to ${left.index + 1} ${left.target.label}` }).addEventListener(
				'click',
				() => void this.goToStep(active, step),
			);
		}
	}

	private walkButton(
		row: HTMLElement,
		cls: string,
		label: string | null,
		before: string,
		after: string,
		onClick: () => void,
	): void {
		const button = row.createEl('button', { cls: `wt-walk-button ${cls}` });
		// The label goes in its own span: Obsidian centres button content with flexbox, which defeats text-overflow.
		if (label !== null) button.createSpan({ cls: 'wt-walk-label', text: `${before}${label}${after}` });
		button.disabled = label === null;
		if (label !== null) button.setAttr('aria-label', `${before ? 'Previous' : 'Next'}: ${label}`);
		button.addEventListener('click', onClick);
	}

	/** One line per other trail through the open note: `name ◀ previous · next ▶`. These walk node to node. */
	private renderCrossroads(el: HTMLElement): void {
		const note = this.app.workspace.getActiveFile();
		if (!note || this.others.length === 0) return;
		const section = el.createDiv({ cls: 'wt-crossroads' });
		section.createDiv({ cls: 'wt-crossroads-title', text: 'Other trails through this note' });

		for (const other of this.others) {
			const position = nodesTargeting(other.trail, note.path)[0] ?? 0;
			const row = section.createDiv({ cls: 'wt-crossroad' });
			row.createEl('a', { cls: 'wt-crossroad-name', text: other.trail.name }).addEventListener('click', () =>
				this.selectTrail(other.trail.path, blockOfNode(other.trail, position)),
			);
			const nav = row.createSpan({ cls: 'wt-crossroad-nav' });
			this.crossroadLink(nav, other, position - 1, '◀ ');
			nav.createSpan({ text: ' · ' });
			this.crossroadLink(nav, other, position + 1, '', ' ▶');
		}
	}

	private crossroadLink(nav: HTMLElement, trail: LoadedTrail, index: number, before: string, after = ''): void {
		const node = trail.trail.nodes[index];
		if (!node) {
			nav.createSpan({ cls: 'wt-muted', text: `${before}—${after}` });
			return;
		}
		nav.createEl('a', { text: `${before}${node.target.label}${after}` }).addEventListener(
			'click',
			() => void this.openNode(trail, index),
		);
	}

	private selectTrail(path: string, step?: number): void {
		const chosen = this.choices.find((t) => t.trail.path === path) ?? this.others.find((t) => t.trail.path === path);
		const note = this.app.workspace.getActiveFile();
		this.walk = {
			...this.walk,
			trailPath: path,
			step: step ?? (chosen && note ? positionForNote(chosen.trail, note.path, null) : null),
		};
		this.resetBlockState();
		this.app.workspace.requestSaveLayout();
		void this.refresh(true);
	}

	private toggle(set: Set<number>, line: number): void {
		if (!set.delete(line)) set.add(line);
		this.render(false);
	}

	private iconButton(parent: HTMLElement, icon: string, label: string, onClick: (evt: MouseEvent) => void): void {
		const button = parent.createEl('button', { cls: 'clickable-icon', attr: { 'aria-label': label } });
		setIcon(button, icon);
		button.addEventListener('click', onClick);
	}

	/**
	 * Opens the trail note in edit mode, in the tab that already shows it if there is one.
	 * Mod-click opens a new tab. The walk position is kept: the trail note never counts as off trail.
	 */
	private async openTrailNote(loaded: LoadedTrail, evt: MouseEvent): Promise<MarkdownView | null> {
		const file = this.app.vault.getFileByPath(loaded.trail.path);
		if (!file) return null;
		const { workspace } = this.app;
		const existing = workspace
			.getLeavesOfType('markdown')
			.find((leaf) => leaf.view instanceof MarkdownView && leaf.view.file?.path === file.path);
		const leaf = Keymap.isModEvent(evt) || !existing ? workspace.getLeaf(Keymap.isModEvent(evt)) : existing;
		await leaf.openFile(file, { active: true, state: { mode: 'source' } });
		await workspace.revealLeaf(leaf);
		return leaf.view instanceof MarkdownView ? leaf.view : null;
	}

	/** Opens the trail note with `span` selected and scrolled to the middle, ready to edit. */
	private async editSpan(loaded: LoadedTrail, span: Span, evt: MouseEvent): Promise<void> {
		const view = await this.openTrailNote(loaded, evt);
		if (!view) return;
		const { editor } = view;
		const from = editor.offsetToPos(span.start);
		const to = editor.offsetToPos(span.end);
		editor.setSelection(from, to);
		editor.scrollIntoView({ from, to }, true);
		editor.focus();
	}

	/** A menu with a size each for nodes, node-context and context-notes. */
	private showTextSizeMenu(evt: MouseEvent): void {
		const menu = new Menu();
		const group = (title: string, key: SizeKey) => {
			menu.addItem((item) => item.setTitle(title).setIsLabel(true));
			for (const { size, label } of TEXT_SIZES) {
				menu.addItem((item) =>
					item
						.setTitle(label)
						.setChecked(this.walk[key] === size)
						.onClick(() => {
							this.walk[key] = size;
							this.app.workspace.requestSaveLayout();
							this.render(false);
						}),
				);
			}
		};
		group('Nodes', 'nodeSize');
		menu.addSeparator();
		group('Node-context', 'nodeContextSize');
		menu.addSeparator();
		group('Context-notes', 'contextSize');
		menu.showAtMouseEvent(evt);
	}

	/** Expand all: every section open, every block in full. Collapse all: every section folded, every block cut to one line. */
	private setAllOpen(loaded: LoadedTrail, open: boolean): void {
		this.resetBlockState();
		for (const block of loaded.trail.blocks) {
			if (open && block.kind !== 'heading') this.expanded.add(block.span.line);
			if (!open && block.kind === 'heading') this.collapsed.add(block.span.line);
		}
		this.render(false);
	}

	private resetBlockState(): void {
		this.expanded.clear();
		this.collapsed.clear();
	}

	/** Moves the walk to a step: a node opens its note, a context-note goes to {@link goToContext}. */
	private async goToStep(loaded: LoadedTrail, step: number): Promise<void> {
		const block = loaded.trail.blocks[step];
		if (block?.kind === 'node') await this.openNode(loaded, block.index);
		else if (block?.kind === 'context') await this.goToContext(loaded, step);
	}

	/**
	 * Moves the walk to a context-note. The open note stays if it's either end of
	 * the context-note's jump (or the trail note); otherwise the node before opens,
	 * which brings the walk back on the trail.
	 */
	private async goToContext(loaded: LoadedTrail, step: number): Promise<void> {
		this.moveTo(loaded, step);
		const { before, after } = neighbours(loaded.trail, step);
		const open = this.app.workspace.getActiveFile()?.path ?? null;
		const onJump =
			open !== null && (open === loaded.trail.path || [before, after].some((n) => n?.target.resolvedPath === open));
		if (!onJump && before?.target.resolvedPath) await this.openTarget(loaded, before);
		else await this.refresh(true);
	}

	/** Moves the walk to a node and opens its note. A broken link opens the way Obsidian does: it creates the note. */
	private async openNode(loaded: LoadedTrail, index: number): Promise<void> {
		const node = loaded.trail.nodes[index];
		if (!node) return;
		this.moveTo(loaded, blockOfNode(loaded.trail, index));
		await this.openTarget(loaded, node);
	}

	private moveTo(loaded: LoadedTrail, step: number): void {
		if (loaded.trail.path !== this.walk.trailPath) this.resetBlockState();
		this.walk = { ...this.walk, trailPath: loaded.trail.path, step };
		this.app.workspace.requestSaveLayout();
	}

	private async openTarget(loaded: LoadedTrail, node: NodeBlock): Promise<void> {
		const { resolvedPath, linkpath, subpath } = node.target;
		const link = (resolvedPath ?? linkpath) + (subpath ?? '');
		const alreadyOpen = this.app.workspace.getActiveFile()?.path === resolvedPath;
		await this.app.workspace.openLinkText(link, loaded.trail.path, false);
		// Opening a heading in the note that's already open doesn't fire file-open.
		if (alreadyOpen) await this.refresh(true);
	}

	/** Links inside rendered context open like links in a note. */
	private onLinkClick(evt: MouseEvent): void {
		const link = (evt.target as HTMLElement).closest<HTMLElement>('a.internal-link');
		const href = link?.dataset.href ?? link?.getAttr('href');
		if (!href || !this.active) return;
		evt.preventDefault();
		void this.app.workspace.openLinkText(href, this.active.trail.path, Keymap.isModEvent(evt));
	}

	/** Page preview on hover, for nodes and for links in context. */
	private onLinkHover(evt: MouseEvent): void {
		const link = (evt.target as HTMLElement).closest<HTMLElement>('a.internal-link, a.wt-node-label');
		const href = link?.dataset.href ?? link?.getAttr('href');
		if (!link || !href || !this.active) return;
		this.app.workspace.trigger('hover-link', {
			event: evt,
			source: VIEW_TYPE_TRAIL_SIDEBAR,
			hoverParent: this,
			targetEl: link,
			linktext: href,
			sourcePath: this.active.trail.path,
		});
	}
}

/** A walk button's label: a node's name, or a context-note's first line (cut to fit by CSS). */
function stepLabel(text: string, block: TrailBlock): string | null {
	if (block.kind === 'node') return block.target.label;
	if (block.kind !== 'context') return null;
	const markdown = headMarkdown(text, block) ?? childrenMarkdown(text, block) ?? '';
	return markdown.split('\n')[0]?.trim() || '·';
}

function uniqueTrails(trails: (LoadedTrail | null)[]): LoadedTrail[] {
	const seen = new Set<string>();
	return trails.filter((t): t is LoadedTrail => {
		if (!t || seen.has(t.trail.path)) return false;
		seen.add(t.trail.path);
		return true;
	});
}
