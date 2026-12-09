import type { Plugin } from 'obsidian';
import type { TrailIndex } from '../ui/trail-index';
import { findSidebar, openSidebar } from '../ui/sidebar-leaf';
import { newTrail } from '../ui/trail-note';
import { openTrail } from './open-trail';
import { walkCommand } from './walk';

/** Registers the ribbon icon and every command. */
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
		callback: () => openTrail(app, index),
	});
	plugin.addCommand({
		id: 'new-trail',
		name: 'Create new trail',
		callback: () => void newTrail(app, (path) => void findSidebar(app).then((view) => view?.showTrail(path))),
	});
	plugin.addCommand({
		id: 'next-step',
		name: 'Go to next step',
		checkCallback: (checking) => walkCommand(app, 1, checking),
	});
	plugin.addCommand({
		id: 'previous-step',
		name: 'Go to previous step',
		checkCallback: (checking) => walkCommand(app, -1, checking),
	});
}
