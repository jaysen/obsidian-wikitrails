/**
 * Plugin settings, saved in the plugin's data.json. Kept pure, so they can be
 * checked without Obsidian. The Display popover edits them today; a settings
 * tab can later edit the same values through the same {@link SettingsHost}.
 */

export type TextSize = 'small' | 'medium' | 'large';
/** Rail: a line down the left with badges and dots. Cards: the rail, with each step in a card joined to its badge. */
export type TimelineStyle = 'rail' | 'cards';

/** How the timeline looks. The same in every sidebar and for every trail. */
export interface DisplaySettings {
	/** Text size presets for nodes, node-context and context-notes. */
	nodeSize: TextSize;
	nodeContextSize: TextSize;
	contextSize: TextSize;
	style: TimelineStyle;
	/** Focus, in either style: steps larger the closer they are to the current one. */
	focus: boolean;
}

export interface WikiTrailsSettings {
	display: DisplaySettings;
}

export const DEFAULT_SETTINGS: WikiTrailsSettings = {
	display: { nodeSize: 'medium', nodeContextSize: 'medium', contextSize: 'medium', style: 'rail', focus: true },
};

export const TEXT_SIZES: readonly { value: TextSize; label: string }[] = [
	{ value: 'small', label: 'Small' },
	{ value: 'medium', label: 'Medium' },
	{ value: 'large', label: 'Large' },
];

export const TIMELINE_STYLES: readonly { value: TimelineStyle; label: string }[] = [
	{ value: 'rail', label: 'Rail' },
	{ value: 'cards', label: 'Cards' },
];

/** What the views need from the plugin: the current settings, and one way to change them. */
export interface SettingsHost {
	readonly settings: WikiTrailsSettings;
	/** Saves the change and redraws every view that shows it. */
	updateDisplay(change: Partial<DisplaySettings>): Promise<void>;
}

/** Reads saved settings, as `loadData()` returns them: anything missing or invalid gets its default. */
export function normalizeSettings(raw: unknown): WikiTrailsSettings {
	const display = isRecord(raw) && isRecord(raw.display) ? raw.display : {};
	const defaults = DEFAULT_SETTINGS.display;
	return {
		display: {
			nodeSize: oneOf(TEXT_SIZES, display.nodeSize, defaults.nodeSize),
			nodeContextSize: oneOf(TEXT_SIZES, display.nodeContextSize, defaults.nodeContextSize),
			contextSize: oneOf(TEXT_SIZES, display.contextSize, defaults.contextSize),
			style: oneOf(TIMELINE_STYLES, display.style, defaults.style),
			focus: typeof display.focus === 'boolean' ? display.focus : defaults.focus,
		},
	};
}

function oneOf<T extends string>(choices: readonly { value: T }[], value: unknown, fallback: T): T {
	return choices.find((choice) => choice.value === value)?.value ?? fallback;
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}
