import type { App, Plugin } from 'obsidian';
import { findSidebar, hasSidebar, loadedSidebar, openSidebar } from '../ui/sidebar-leaf';
import { TrailPickerModal } from '../ui/trail-picker';
import type { TrailIndex } from '../vault/trail-index';
import { newTrail } from '../vault/trail-note';

/**
 * Registers the ribbon icon and every command. Registration only: the actions
 * live in vault/ and core/, and nothing imports from here but main.ts. Commands
 * may reach ui/ only to open the sidebar or the trail picker.
 */
export function registerCommands(plugin: Plugin, index: TrailIndex): void {
	const { app } = plugin;
	plugin.addRibbonIcon('route', 'Open trail sidebar', () => void openSidebar(app));
	plugin.addCommand({
		id: 'open-trail-sidebar',
		name: 'Open trail sidebar',
		callback: () => void openSidebar(app),
	});
	plugin.addCommand({
		id: 'open-trail',
		name: 'Open trail',
		// The trail chosen becomes the sidebar's active trail.
		callback: () =>
			new TrailPickerModal(app, index, (file) => {
				void openSidebar(app).then((view) => view?.showTrail(file.path));
			}).open(),
	});
	plugin.addCommand({
		id: 'new-trail',
		name: 'Create new trail',
		callback: () => void newTrail(app, (path) => void findSidebar(app).then((view) => view?.showTrail(path))),
	});
	plugin.addCommand({
		id: 'next-step',
		name: 'Go to next step',
		checkCallback: (checking) => walk(app, 1, checking),
	});
	plugin.addCommand({
		id: 'previous-step',
		name: 'Go to previous step',
		checkCallback: (checking) => walk(app, -1, checking),
	});
}

/**
 * The next- and previous-step commands: available while the sidebar is open
 * and there's a step to go to. A sidebar Obsidian hasn't loaded yet can't say,
 * so the command shows and loads it when used.
 */
function walk(app: App, delta: 1 | -1, checking: boolean): boolean {
	if (!hasSidebar(app)) return false;
	if (checking) return loadedSidebar(app)?.canWalk(delta) ?? true;
	void findSidebar(app).then((view) => view?.walkBy(delta));
	return true;
}
