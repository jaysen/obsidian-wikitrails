import { App, FuzzyMatch, FuzzySuggestModal, TFile } from 'obsidian';
import type { TrailIndex } from '../vault/trail-index';

/** Every trail in the vault, by name, with fuzzy search. Choosing one hands its file to `onChoose`. */
export class TrailPickerModal extends FuzzySuggestModal<TFile> {
	constructor(
		app: App,
		private readonly index: TrailIndex,
		private readonly onChoose: (file: TFile) => void,
	) {
		super(app);
		this.setPlaceholder('Find a trail…');
		this.emptyStateText = 'No trails found. A trail is a note with type: trail in its front matter.';
	}

	getItems(): TFile[] {
		return this.index
			.paths()
			.map((path) => this.app.vault.getFileByPath(path))
			.filter((file): file is TFile => file !== null)
			.sort((a, b) => a.basename.localeCompare(b.basename));
	}

	getItemText(file: TFile): string {
		return file.basename;
	}

	/** The name, then its folder underneath, so trails with the same name can be told apart. */
	renderSuggestion(match: FuzzyMatch<TFile>, el: HTMLElement): void {
		super.renderSuggestion(match, el);
		const folder = match.item.parent?.path;
		if (folder && folder !== '/') el.createDiv({ cls: 'wt-picker-folder', text: folder });
	}

	onChooseItem(file: TFile): void {
		this.onChoose(file);
	}
}
