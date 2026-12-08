import type { ContextBlock, NodeBlock, Span } from './types';

/** A separator written between a node's link and its text: `[[X]] - why`, `[[X]]: why`. */
const NODE_SEPARATOR = /^[-–—:][ \t]*/;

/**
 * The Markdown to render for a block's first line. For a node, any separator
 * after the link is dropped, or `- Start here` would render as a list.
 */
export function headMarkdown(text: string, block: NodeBlock | ContextBlock): string | null {
	if (!block.head) return null;
	const head = slice(text, block.head);
	const markdown = block.kind === 'node' ? head.replace(NODE_SEPARATOR, '') : head;
	return markdown.trim() === '' ? null : markdown;
}

/** The Markdown to render for a block's nested bullets, with their shared indent removed. */
export function childrenMarkdown(text: string, block: NodeBlock | ContextBlock): string | null {
	return block.children ? dedent(slice(text, block.children)) : null;
}

/** Removes the whitespace every non-blank line starts with. */
export function dedent(markdown: string): string {
	const lines = markdown.split('\n');
	const indents = lines
		.filter((line) => line.trim() !== '')
		.map((line) => /^[ \t]*/.exec(line)?.[0].length ?? 0);
	const common = Math.min(...indents);
	if (!Number.isFinite(common) || common === 0) return markdown;
	return lines.map((line) => line.slice(Math.min(common, /^[ \t]*/.exec(line)?.[0].length ?? 0))).join('\n');
}

function slice(text: string, span: Span): string {
	return text.slice(span.start, span.end);
}
