import { DisplaySettings, SettingsHost, TEXT_SIZES, TIMELINE_STYLES, TextSize, TimelineStyle } from '../settings';
import type { DisplayRow } from './display-popover';

type SizeKey = 'nodeSize' | 'nodeContextSize' | 'contextSize';

/** The Display popover's rows: the timeline style and focus, then a size each for nodes, node-context and context-notes. */
export function displayRows(host: SettingsHost): DisplayRow[] {
	const { display } = host.settings;
	const set = (change: Partial<DisplaySettings>) => void host.updateDisplay(change);
	const sizeRow = (label: string, key: SizeKey): DisplayRow<TextSize> => ({
		label,
		options: TEXT_SIZES.map(({ value, label }) => ({ value, label: label.charAt(0), title: label })),
		current: display[key],
		onChange: (size) => set({ [key]: size }),
	});
	const styleRow: DisplayRow<TimelineStyle> = {
		label: 'Style',
		options: [...TIMELINE_STYLES],
		current: display.style,
		onChange: (style) => set({ style }),
	};
	const focusRow: DisplayRow<'off' | 'on'> = {
		label: 'Focus',
		options: [
			{ value: 'off', label: 'Off' },
			{ value: 'on', label: 'On' },
		],
		current: display.focus ? 'on' : 'off',
		onChange: (value) => set({ focus: value === 'on' }),
	};
	// Each row is typed by its own values; the popover only hands back values a row offered.
	return [
		styleRow,
		focusRow,
		sizeRow('Nodes', 'nodeSize'),
		sizeRow('Node-context', 'nodeContextSize'),
		sizeRow('Context-notes', 'contextSize'),
	] as DisplayRow[];
}
