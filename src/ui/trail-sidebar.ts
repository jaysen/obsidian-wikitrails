import { Component, debounce, ItemView, Keymap, MarkdownView, ViewStateResult, WorkspaceLeaf } from 'obsidian';
import { newTrail } from '../commands/new-trail';
import type { SettingsHost } from '../settings';
import type { NodeBlock, Span } from '../trail/types';
import { sectionsContaining } from '../trail/sections';
import {
	blockOfNode,
	clampStep,
	neighbours,
	nodeForContext,
	positionForNote,
	stepAfter,
	stepBefore,
} from '../trail/walk';
import { renderCrossroads } from './crossroads';
import { renderSidebarHeader } from './sidebar-header';
import { DisplayPopover, openDisplayPopover } from './display-popover';
import { displayRows } from './display-rows';
import { TrailPickerModal } from './trail-picker';
import { renderTimeline } from './timeline';
import type { TrailIndex, TrailIndexChange } from './trail-index';
import { LoadedTrail, loadTrail, loadTrailAt, trailsThrough } from './vault-trails';

export const VIEW_TYPE_TRAIL_SIDEBAR = 'wiki-trails-sidebar';

/** Where the walk is, kept across restarts through Obsidian's saved layout. Display settings are the plugin's, not the view's. */
interface WalkState {
	/** The trail picked in the dropdown. */
	trailPath: string | null;
	/** The walk position: a step, as a block index. An index, not a note, so a repeated note is unambiguous. */
	step: number | null;
	/** Hide context-notes and show only the nodes. The walk then steps through nodes only. */
	outline: boolean;
}

/**
 * The trail sidebar (docs/sidebar-design-2.md): walk buttons, the active
 * trail's timeline, and one line for each other trail through the open note.
 */
export class TrailSidebarView extends ItemView {
	private walk: WalkState = { trailPath: null, step: null, outline: false };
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
	private display: DisplayPopover | null = null;
	private refreshToken = 0;
	private readonly requestRefresh = debounce(() => void this.refresh(false), 200, true);

	constructor(
		leaf: WorkspaceLeaf,
		private readonly host: SettingsHost,
		private readonly index: TrailIndex,
	) {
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
		const { workspace } = this.app;

		this.registerEvent(workspace.on('file-open', () => void this.refresh(true)));
		this.register(this.index.subscribe((change) => this.onIndexChange(change)));
		this.registerDomEvent(this.contentEl, 'click', (evt) => this.onLinkClick(evt));
		this.registerDomEvent(this.contentEl, 'mouseover', (evt) => this.onLinkHover(evt));

		workspace.onLayoutReady(() => void this.refresh(true));
	}

	async onClose(): Promise<void> {
		// Drop a refresh that's due, and one already running, so neither draws into a closed view.
		this.requestRefresh.cancel();
		this.refreshToken++;
		this.display?.close();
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
		};
		await super.setState(state, result);
		await this.refresh(true);
	}

	/** Follows a renamed or deleted active trail, then refreshes for any trail change. */
	private onIndexChange(change: TrailIndexChange): void {
		const { trailPath } = this.walk;
		if (change.kind === 'renamed' && change.from === trailPath) this.walk.trailPath = change.to;
		if (change.kind === 'deleted' && change.path === trailPath) this.walk = { ...this.walk, trailPath: null, step: null };
		this.requestRefresh();
	}

	/** Redraws with the current display settings. */
	displayChanged(): void {
		this.render(false);
	}

	/** Walks one step forward or back. Returns false when there's nowhere to go. */
	walkBy(delta: 1 | -1): boolean {
		const target = this.neighbourStep(delta);
		if (!this.active || target === null) return false;
		void this.goToStep(this.active, target);
		return true;
	}

	/** Makes a trail active with no current node, as if picked in the dropdown. */
	showTrail(path: string): void {
		this.selectTrail(path);
	}

	private newTrail(): void {
		void newTrail(this.app, (path) => this.showTrail(path));
	}

	private pickTrail(): void {
		new TrailPickerModal(this.app, this.index, (file) => this.showTrail(file.path)).open();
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

		const through = note ? await trailsThrough(this.app, this.index.paths(), note) : [];
		const own = note && this.index.has(note.path) ? await loadTrail(this.app, note) : null;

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
			const empty = el.createDiv({ cls: 'wt-empty' });
			empty.createDiv({ text: 'Open a note on a trail, or a trail note, to walk it.' });
			empty
				.createEl('button', { cls: 'mod-cta wt-new-trail', text: 'New trail' })
				.addEventListener('click', () => this.newTrail());
			empty
				.createEl('button', { cls: 'wt-new-trail', text: 'Open trail' })
				.addEventListener('click', () => this.pickTrail());
			return;
		}

		renderSidebarHeader(el, {
			active,
			choices: this.choices,
			step: this.walk.step,
			outline: this.walk.outline,
			offTrail: this.offTrail,
			canWalk: (delta) => this.neighbourStep(delta) !== null,
			onWalk: (delta) => this.walkBy(delta),
			onGoToStep: (step) => void this.goToStep(active, step),
			onSelectTrail: (path) => this.selectTrail(path),
			onPickTrail: () => this.pickTrail(),
			onNewTrail: () => this.newTrail(),
			onToggleDisplay: (evt) => this.toggleDisplay(evt),
			onOpenTrailNote: (evt) => void this.openTrailNote(active, evt),
			onSetAllOpen: (open) => this.setAllOpen(active, open),
			onToggleOutline: () => this.toggleOutline(),
		});
		const body = el.createDiv({ cls: 'wt-scroll' });
		const current = renderTimeline(body, {
			app: this.app,
			component: this.renderScope,
			loaded: active,
			step: this.walk.step,
			outline: this.walk.outline,
			display: this.host.settings.display,
			expanded: this.expanded,
			collapsed: this.collapsed,
			onOpenNode: (i) => void this.openNode(active, i),
			onStep: (i) => void this.goToStep(active, i),
			onToggle: (line) => this.toggle(this.expanded, line),
			onToggleSection: (line) => this.toggle(this.collapsed, line),
			onEditSpan: (span, evt) => void this.editSpan(active, span, evt),
		});
		const note = this.app.workspace.getActiveFile();
		if (note) {
			renderCrossroads(body, {
				notePath: note.path,
				others: this.others,
				onSelectTrail: (path, step) => this.selectTrail(path, step),
				onOpenNode: (loaded, index) => void this.openNode(loaded, index),
			});
		}

		if (scrollToCurrent && current) current.scrollIntoView({ block: 'nearest' });
		else body.scrollTop = scrollTop;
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

	private toggleOutline(): void {
		this.walk.outline = !this.walk.outline;
		this.app.workspace.requestSaveLayout();
		// Refresh, not just render: a context-note step that's now hidden moves to its node.
		void this.refresh(false);
	}

	private toggle(set: Set<number>, line: number): void {
		if (!set.delete(line)) set.add(line);
		this.render(false);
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

	/** Opens or closes the Display popover. */
	private toggleDisplay(evt: MouseEvent): void {
		if (this.display) {
			this.display.close();
			return;
		}
		this.display = openDisplayPopover(evt.currentTarget as HTMLElement, displayRows(this.host), () => (this.display = null));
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

	/** Moves the walk to a context-note, opening a node on its jump if the open note isn't one ({@link nodeForContext}). */
	private async goToContext(loaded: LoadedTrail, step: number): Promise<void> {
		this.moveTo(loaded, step);
		const node = nodeForContext(loaded.trail, step, this.app.workspace.getActiveFile()?.path ?? null);
		if (node) await this.openTarget(loaded, node);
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

function uniqueTrails(trails: (LoadedTrail | null)[]): LoadedTrail[] {
	const seen = new Set<string>();
	return trails.filter((t): t is LoadedTrail => {
		if (!t || seen.has(t.trail.path)) return false;
		seen.add(t.trail.path);
		return true;
	});
}
