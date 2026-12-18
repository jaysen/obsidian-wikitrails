import { Plugin } from 'obsidian';
import { registerCommands } from './commands';
import { DEFAULT_SETTINGS, DisplaySettings, normalizeSettings, SettingsHost, WikiTrailsSettings } from './settings';
import { TrailIndex } from './vault/trail-index';
import { TrailSidebarView, VIEW_TYPE_TRAIL_SIDEBAR } from './ui/trail-sidebar';

/** Wiki trails: lifecycle and settings only. Feature code lives in commands/, ui/, vault/ and core/. */
export default class WikiTrailsPlugin extends Plugin implements SettingsHost {
	settings: WikiTrailsSettings = DEFAULT_SETTINGS;

	async onload() {
		this.settings = normalizeSettings(await this.loadData());
		const index = this.addChild(new TrailIndex(this.app));
		this.registerView(VIEW_TYPE_TRAIL_SIDEBAR, (leaf) => new TrailSidebarView(leaf, this, index));
		this.registerHoverLinkSource(VIEW_TYPE_TRAIL_SIDEBAR, { display: 'Wiki trails', defaultMod: true });
		registerCommands(this, index);
	}

	async updateDisplay(change: Partial<DisplaySettings>): Promise<void> {
		this.settings = { ...this.settings, display: { ...this.settings.display, ...change } };
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TRAIL_SIDEBAR)) {
			if (leaf.view instanceof TrailSidebarView) leaf.view.displayChanged();
		}
		await this.saveData(this.settings);
	}
}
