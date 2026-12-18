import { blockOfNode, nodesTargeting } from '../core/walk';
import type { LoadedTrail } from '../vault/vault-trails';

export interface CrossroadsOptions {
	/** The open note. */
	notePath: string;
	/** Trails through the open note, other than the active one. */
	others: LoadedTrail[];
	/** Makes a trail active at a step, as a block index. */
	onSelectTrail: (path: string, step: number) => void;
	/** Walks a trail to a node, by node index, and opens its note. */
	onOpenNode: (loaded: LoadedTrail, index: number) => void;
}

/** One line per other trail through the open note: `name ◀ previous · next ▶`. These walk node to node. */
export function renderCrossroads(el: HTMLElement, opts: CrossroadsOptions): void {
	if (opts.others.length === 0) return;
	const section = el.createDiv({ cls: 'wt-crossroads' });
	section.createDiv({ cls: 'wt-crossroads-title', text: 'Other trails through this note' });

	for (const other of opts.others) {
		const position = nodesTargeting(other.trail, opts.notePath)[0] ?? 0;
		const row = section.createDiv({ cls: 'wt-crossroad' });
		row.createEl('a', { cls: 'wt-crossroad-name', text: other.trail.name }).addEventListener('click', () =>
			opts.onSelectTrail(other.trail.path, blockOfNode(other.trail, position)),
		);
		const nav = row.createSpan({ cls: 'wt-crossroad-nav' });
		crossroadLink(nav, other, position - 1, opts, '◀ ');
		nav.createSpan({ text: ' · ' });
		crossroadLink(nav, other, position + 1, opts, '', ' ▶');
	}
}

function crossroadLink(
	nav: HTMLElement,
	loaded: LoadedTrail,
	index: number,
	opts: CrossroadsOptions,
	before: string,
	after = '',
): void {
	const node = loaded.trail.nodes[index];
	if (!node) {
		nav.createSpan({ cls: 'wt-muted', text: `${before}—${after}` });
		return;
	}
	nav.createEl('a', { text: `${before}${node.target.label}${after}` }).addEventListener('click', () =>
		opts.onOpenNode(loaded, index),
	);
}
