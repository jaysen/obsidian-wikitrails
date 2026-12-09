import { App, MarkdownView, moment, normalizePath, Notice, PaneType, TFile } from 'obsidian';
import { newTrailText, untitledTrailName } from '../trail/new-trail';
import type { Span } from '../trail/types';

/** How long to wait for the metadata cache to read a new trail before opening it anyway. */
const CACHE_TIMEOUT_MS = 2000;

/**
 * Opens a trail note in edit mode, in the tab that already shows it if there is one.
 * `newLeaf` asks for a new tab, split or window instead, as `Keymap.isModEvent` gives
 * it for a mod-click. The walk position is kept: the trail note never counts as off trail.
 */
export async function openTrailNote(app: App, path: string, newLeaf: PaneType | boolean): Promise<MarkdownView | null> {
	const file = app.vault.getFileByPath(path);
	if (!file) return null;
	const { workspace } = app;
	const existing = workspace
		.getLeavesOfType('markdown')
		.find((leaf) => leaf.view instanceof MarkdownView && leaf.view.file?.path === file.path);
	const leaf = newLeaf || !existing ? workspace.getLeaf(newLeaf) : existing;
	await leaf.openFile(file, { active: true, state: { mode: 'source' } });
	await workspace.revealLeaf(leaf);
	return leaf.view instanceof MarkdownView ? leaf.view : null;
}

/** Opens a trail note with `span` selected and scrolled to the middle, ready to edit. */
export async function editSpan(app: App, path: string, span: Span, newLeaf: PaneType | boolean): Promise<void> {
	const view = await openTrailNote(app, path, newLeaf);
	if (!view) return;
	const { editor } = view;
	const from = editor.offsetToPos(span.start);
	const to = editor.offsetToPos(span.end);
	editor.setSelection(from, to);
	editor.scrollIntoView({ from, to }, true);
	editor.focus();
}

/**
 * Creates a trail note, hands its path to `select` (the sidebar, to make it the
 * active trail), then opens it in a new tab with the cursor on the intro bullet.
 * If the note can't be created, says so in a notice.
 */
export async function newTrail(app: App, select?: (path: string) => void): Promise<void> {
	let file: TFile;
	try {
		file = await createTrail(app);
	} catch (error) {
		new Notice(`Couldn't create the trail: ${error instanceof Error ? error.message : String(error)}`);
		return;
	}
	select?.(file.path);
	const view = await openTrailNote(app, file.path, 'tab');
	if (!view) return;
	const { editor } = view;
	editor.setCursor(editor.offsetToPos(editor.getValue().length));
	editor.focus();
}

/**
 * Creates a trail note in the folder Obsidian uses for new notes. Resolves once
 * the metadata cache has read its front matter, so it already counts as a trail.
 */
async function createTrail(app: App): Promise<TFile> {
	const parent = app.fileManager.getNewFileParent(app.workspace.getActiveFile()?.path ?? '');
	const path = normalizePath(`${parent.path}/${untitledTrailName(parent.children.map((child) => child.name))}.md`);

	const { metadataCache } = app;
	let ref: ReturnType<typeof metadataCache.on> | null = null;
	let timer = 0;
	const cached = new Promise<void>((resolve) => {
		ref = metadataCache.on('changed', (file) => {
			if (file.path === path) resolve();
		});
		timer = window.setTimeout(resolve, CACHE_TIMEOUT_MS);
	});
	try {
		const file = await app.vault.create(path, newTrailText(crypto.randomUUID(), moment().format('YYYY-MM-DD')));
		await cached;
		return file;
	} finally {
		if (ref) metadataCache.offref(ref);
		window.clearTimeout(timer);
	}
}
