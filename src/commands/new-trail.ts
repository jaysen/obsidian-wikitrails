import { App, MarkdownView, moment, normalizePath, Notice, TFile } from 'obsidian';
import { newTrailText, untitledTrailName } from '../trail/new-trail';

/** How long to wait for the metadata cache to read a new trail before opening it anyway. */
const CACHE_TIMEOUT_MS = 2000;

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
	await openForEditing(app, file);
}

/**
 * Creates a trail note in the folder Obsidian uses for new notes. Resolves once
 * the metadata cache has read its front matter, so it already counts as a trail.
 */
async function createTrail(app: App): Promise<TFile> {
	const parent = app.fileManager.getNewFileParent(app.workspace.getActiveFile()?.path ?? '');
	const pathFor = (name: string) => normalizePath(`${parent.path}/${name}.md`);
	const path = pathFor(untitledTrailName(parent.children.map((child) => child.name)));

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

async function openForEditing(app: App, file: TFile): Promise<void> {
	const leaf = app.workspace.getLeaf('tab');
	await leaf.openFile(file, { active: true, state: { mode: 'source' } });
	if (!(leaf.view instanceof MarkdownView)) return;
	const { editor } = leaf.view;
	editor.setCursor(editor.offsetToPos(editor.getValue().length));
	editor.focus();
}
