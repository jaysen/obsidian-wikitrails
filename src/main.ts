import { Plugin } from 'obsidian';
import { registerCommands } from './commands';
import { TrailSidebarView, VIEW_TYPE_TRAIL_SIDEBAR } from './ui/trail-sidebar';

/** Wiki trails: lifecycle only. Feature code lives in trail/, commands/ and ui/. */
export default class WikiTrailsPlugin extends Plugin {
	async onload() {
		this.registerView(VIEW_TYPE_TRAIL_SIDEBAR, (leaf) => new TrailSidebarView(leaf));
		this.registerHoverLinkSource(VIEW_TYPE_TRAIL_SIDEBAR, { display: 'Wiki trails', defaultMod: true });
		registerCommands(this);
	}
}
