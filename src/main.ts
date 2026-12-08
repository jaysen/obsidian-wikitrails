import { Plugin } from 'obsidian';
import { newTrail } from './commands/new-trail';
import { TrailPickerModal } from './ui/trail-picker';
import { TrailSidebarView, VIEW_TYPE_TRAIL_SIDEBAR } from './ui/trail-sidebar';

/** Wiki trails: lifecycle only. Feature code lives in trail/, commands/ and ui/. */
export default class WikiTrailsPlugin extends Plugin {
	async onload() {
		this.registerView(VIEW_TYPE_TRAIL_SIDEBAR, (leaf) => new TrailSidebarView(leaf));
		this.registerHoverLinkSource(VIEW_TYPE_TRAIL_SIDEBAR, { display: 'Wiki trails', defaultMod: true });

		this.addRibbonIcon('route', 'Open trail sidebar', () => void this.openSidebar());
		this.addCommand({
			id: 'open-trail-sidebar',
			name: 'Open trail sidebar',
			callback: () => void this.openSidebar(),
		});
		this.addCommand({
			id: 'open-trail',
			name: 'Open trail',
			callback: () => this.pickTrail(),
		});
		this.addCommand({
			id: 'new-trail',
			name: 'Create new trail',
			callback: () => void newTrail(this.app, (path) => this.sidebar()?.showTrail(path)),
		});
		this.addCommand({
			id: 'next-step',
			name: 'Go to next step',
			checkCallback: (checking) => this.walk(1, checking),
		});
		this.addCommand({
			id: 'previous-step',
			name: 'Go to previous step',
			checkCallback: (checking) => this.walk(-1, checking),
		});
	}

	private sidebar(): TrailSidebarView | null {
		const view = this.app.workspace.getLeavesOfType(VIEW_TYPE_TRAIL_SIDEBAR)[0]?.view;
		return view instanceof TrailSidebarView ? view : null;
	}

	private walk(delta: 1 | -1, checking: boolean): boolean {
		const view = this.sidebar();
		if (!view) return false;
		return checking ? true : view.walkBy(delta) || true;
	}

	/** Lists every trail with fuzzy search; the one chosen becomes the sidebar's active trail. */
	private pickTrail(): void {
		new TrailPickerModal(this.app, (file) => {
			void this.openSidebar().then((view) => view?.showTrail(file.path));
		}).open();
	}

	private async openSidebar(): Promise<TrailSidebarView | null> {
		const { workspace } = this.app;
		let leaf = workspace.getLeavesOfType(VIEW_TYPE_TRAIL_SIDEBAR)[0] ?? null;
		if (!leaf) {
			leaf = workspace.getRightLeaf(false);
			await leaf?.setViewState({ type: VIEW_TYPE_TRAIL_SIDEBAR, active: true });
		}
		if (leaf) await workspace.revealLeaf(leaf);
		return this.sidebar();
	}
}
