import type { App } from 'obsidian';
import { findSidebar, hasSidebar, loadedSidebar } from '../ui/sidebar-leaf';

/**
 * The next- and previous-step commands: available while the sidebar is open
 * and there's a step to go to. A sidebar Obsidian hasn't loaded yet can't say,
 * so the command shows and loads it when used.
 */
export function walkCommand(app: App, delta: 1 | -1, checking: boolean): boolean {
	if (!hasSidebar(app)) return false;
	if (checking) return loadedSidebar(app)?.canWalk(delta) ?? true;
	void findSidebar(app).then((view) => view?.walkBy(delta));
	return true;
}
