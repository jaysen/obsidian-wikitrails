import type { App } from 'obsidian';
import type { TrailIndex } from '../ui/trail-index';
import { openSidebar } from '../ui/sidebar-leaf';
import { TrailPickerModal } from '../ui/trail-picker';

/** Lists every trail with fuzzy search; the one chosen becomes the sidebar's active trail. */
export function openTrail(app: App, index: TrailIndex): void {
	new TrailPickerModal(app, index, (file) => {
		void openSidebar(app).then((view) => view?.showTrail(file.path));
	}).open();
}
