import type { App } from 'obsidian';
import { TrailSidebarView, VIEW_TYPE_TRAIL_SIDEBAR } from './trail-sidebar';

/** The open trail sidebar, or null if there isn't one. */
export function findSidebar(app: App): TrailSidebarView | null {
	const view = app.workspace.getLeavesOfType(VIEW_TYPE_TRAIL_SIDEBAR)[0]?.view;
	return view instanceof TrailSidebarView ? view : null;
}

/** Opens the trail sidebar in the right split if it isn't open, and shows it. */
export async function openSidebar(app: App): Promise<TrailSidebarView | null> {
	const { workspace } = app;
	let leaf = workspace.getLeavesOfType(VIEW_TYPE_TRAIL_SIDEBAR)[0] ?? null;
	if (!leaf) {
		leaf = workspace.getRightLeaf(false);
		await leaf?.setViewState({ type: VIEW_TYPE_TRAIL_SIDEBAR, active: true });
	}
	if (leaf) await workspace.revealLeaf(leaf);
	return findSidebar(app);
}
