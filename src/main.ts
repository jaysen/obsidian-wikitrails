import { Plugin } from 'obsidian';
import { registerCommands } from './commands';
import { DEFAULT_SETTINGS, DisplaySettings, normalizeSettings, SettingsHost, WikiTrailsSettings } from './settings';
import { TrailSidebarView, VIEW_TYPE_TRAIL_SIDEBAR } from './ui/trail-sidebar';

/** Wiki trails: lifecycle and settings only. Feature code lives in trail/, commands/ and ui/. */
export default class WikiTrailsPlugin extends Plugin implements SettingsHost {
	settings: WikiTrailsSettings = DEFAULT_SETTINGS;

	async onload() {
		this.settings = normalizeSettings(await this.loadData());
		this.registerView(VIEW_TYPE_TRAIL_SIDEBAR, (leaf) => new TrailSidebarView(leaf, this));
		this.registerHoverLinkSource(VIEW_TYPE_TRAIL_SIDEBAR, { display: 'Wiki trails', defaultMod: true });
		registerCommands(this);
	}

	async updateDisplay(change: Partial<DisplaySettings>): Promise<void> {
		this.settings = { ...this.settings, display: { ...this.settings.display, ...change } };
		for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TRAIL_SIDEBAR)) {
			if (leaf.view instanceof TrailSidebarView) leaf.view.displayChanged();
		}
		await this.saveData(this.settings);
	}
}
