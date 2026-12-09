import { App, Keymap, MarkdownView } from 'obsidian';
import type { Span } from '../trail/types';

/**
 * Opens a trail note in edit mode, in the tab that already shows it if there is one.
 * Mod-click opens a new tab. The walk position is kept: the trail note never counts as off trail.
 */
export async function openTrailNote(app: App, path: string, evt: MouseEvent): Promise<MarkdownView | null> {
	const file = app.vault.getFileByPath(path);
	if (!file) return null;
	const { workspace } = app;
	const existing = workspace
		.getLeavesOfType('markdown')
		.find((leaf) => leaf.view instanceof MarkdownView && leaf.view.file?.path === file.path);
	const leaf = Keymap.isModEvent(evt) || !existing ? workspace.getLeaf(Keymap.isModEvent(evt)) : existing;
	await leaf.openFile(file, { active: true, state: { mode: 'source' } });
	await workspace.revealLeaf(leaf);
	return leaf.view instanceof MarkdownView ? leaf.view : null;
}

/** Opens a trail note with `span` selected and scrolled to the middle, ready to edit. */
export async function editSpan(app: App, path: string, span: Span, evt: MouseEvent): Promise<void> {
	const view = await openTrailNote(app, path, evt);
	if (!view) return;
	const { editor } = view;
	const from = editor.offsetToPos(span.start);
	const to = editor.offsetToPos(span.end);
	editor.setSelection(from, to);
	editor.scrollIntoView({ from, to }, true);
	editor.focus();
}
