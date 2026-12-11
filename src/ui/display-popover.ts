/** One row of the display popover: a label and a segmented control. */
export interface DisplayRow<T extends string = string> {
	label: string;
	options: { value: T; label: string; title?: string }[];
	current: T;
	onChange: (value: T) => void;
}

export interface DisplayPopover {
	close(): void;
}

/** Clicks on elements with this class don't count as outside, so the button that opens the popover can also close it. */
export const DISPLAY_TOGGLE_CLASS = 'wt-display-toggle';

/**
 * A small panel under the button that opened it, with one segmented control per
 * row. It stays open while you try settings, and closes on Escape, a click
 * outside, or `close()`. `anchor` finds that button each time: changing a
 * setting redraws the view, which replaces it.
 */
export function openDisplayPopover(
	anchor: () => HTMLElement | null,
	rows: DisplayRow[],
	onClose: () => void,
): DisplayPopover | null {
	const opener = anchor();
	if (!opener) return null;
	const doc = opener.doc;
	const panel = doc.body.createDiv({ cls: 'wt-display-popover', attr: { role: 'dialog', 'aria-label': 'Display' } });
	panel.createDiv({ cls: 'wt-display-title', text: 'Display' });

	for (const row of rows) {
		const rowEl = panel.createDiv({ cls: 'wt-display-row' });
		rowEl.createSpan({ cls: 'wt-display-label', text: row.label });
		const group = rowEl.createDiv({ cls: 'wt-segmented', attr: { role: 'group', 'aria-label': row.label } });
		for (const option of row.options) {
			const button = group.createEl('button', {
				cls: 'wt-segment',
				text: option.label,
				attr: { 'aria-label': option.title ?? option.label, 'aria-pressed': String(option.value === row.current) },
			});
			button.addEventListener('click', () => {
				for (const other of Array.from(group.children)) other.setAttr('aria-pressed', String(other === button));
				row.onChange(option.value);
			});
		}
	}

	const place = () => {
		const box = opener.getBoundingClientRect();
		const width = panel.offsetWidth;
		const viewport = doc.documentElement.clientWidth;
		const left = Math.max(8, Math.min(box.right - width, viewport - width - 8));
		panel.setCssStyles({ top: `${box.bottom + 4}px`, left: `${left}px` });
	};
	place();

	let open = true;
	const close = () => {
		if (!open) return;
		open = false;
		doc.removeEventListener('pointerdown', onPointerDown, true);
		doc.removeEventListener('keydown', onKeyDown, true);
		panel.remove();
		onClose();
	};
	const onPointerDown = (evt: PointerEvent) => {
		const target = evt.target as HTMLElement;
		if (!panel.contains(target) && !target.closest(`.${DISPLAY_TOGGLE_CLASS}`)) close();
	};
	const onKeyDown = (evt: KeyboardEvent) => {
		if (evt.key !== 'Escape') return;
		evt.stopPropagation();
		close();
		anchor()?.focus();
	};
	doc.addEventListener('pointerdown', onPointerDown, true);
	doc.addEventListener('keydown', onKeyDown, true);

	panel.querySelector<HTMLElement>('.wt-segment[aria-pressed="true"]')?.focus();
	return { close };
}
