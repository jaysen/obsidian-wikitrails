import type { App } from 'obsidian';
import { findSidebar } from '../ui/sidebar-leaf';

/** The next- and previous-step commands: available while the sidebar is open. */
export function walkCommand(app: App, delta: 1 | -1, checking: boolean): boolean {
	const view = findSidebar(app);
	if (!view) return false;
	return checking ? true : view.walkBy(delta) || true;
}
