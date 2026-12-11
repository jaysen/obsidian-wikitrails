import type { App, WorkspaceLeaf } from 'obsidian';
import { TrailSidebarView, VIEW_TYPE_TRAIL_SIDEBAR } from './trail-sidebar';

function sidebarLeaf(app: App): WorkspaceLeaf | null {
	return app.workspace.getLeavesOfType(VIEW_TYPE_TRAIL_SIDEBAR)[0] ?? null;
}

/** Whether a trail sidebar is open, loaded or not. */
export function hasSidebar(app: App): boolean {
	return sidebarLeaf(app) !== null;
}

/**
 * The trail sidebar's view as it is now: null if there's no sidebar, or if
 * Obsidian hasn't loaded it yet (a background tab after a restart). For checks
 * that can't wait; anything else uses {@link findSidebar}.
 */
export function loadedSidebar(app: App): TrailSidebarView | null {
	const view = sidebarLeaf(app)?.view;
	return view instanceof TrailSidebarView ? view : null;
}

/** The trail sidebar, loaded first if Obsidian deferred it. Null if there's no sidebar. */
export async function findSidebar(app: App): Promise<TrailSidebarView | null> {
	const leaf = sidebarLeaf(app);
	if (!leaf) return null;
	await leaf.loadIfDeferred();
	return leaf.view instanceof TrailSidebarView ? leaf.view : null;
}

/** Opens the trail sidebar in the right split if it isn't open, and shows it. */
export async function openSidebar(app: App): Promise<TrailSidebarView | null> {
	const { workspace } = app;
	let leaf = sidebarLeaf(app);
	if (!leaf) {
		leaf = workspace.getRightLeaf(false);
		await leaf?.setViewState({ type: VIEW_TYPE_TRAIL_SIDEBAR, active: true });
	}
	if (leaf) await workspace.revealLeaf(leaf);
	return findSidebar(app);
}
