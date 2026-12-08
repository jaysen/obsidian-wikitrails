import type { CachedMetadata, LinkCache, ListItemCache, Loc, SectionCache } from 'obsidian';
import { trailId } from './detection';
import { listMarkerLength, startsWithLink } from './list-marker';
import type {
	BlockParts,
	LinkResolver,
	NodeBlock,
	NodeTarget,
	Span,
	Trail,
	TrailBlock,
} from './types';

/** Sections that aren't part of the trail's body. */
const SKIPPED_SECTIONS = new Set(['yaml', 'thematicBreak']);

/**
 * Builds the timeline for one trail note: every section of the body in order,
 * with top-level list items split into nodes and context-notes.
 *
 * `text` is only sliced by the offsets the cache gives, never parsed.
 */
export function extractTrail(
	path: string,
	text: string,
	cache: CachedMetadata,
	resolve: LinkResolver,
): Trail {
	const items = [...(cache.listItems ?? [])].sort(byLine);
	const links = [...(cache.links ?? [])].sort((a, b) => a.position.start.offset - b.position.start.offset);
	const blocks: TrailBlock[] = [];
	const nodes: NodeBlock[] = [];

	for (const section of cache.sections ?? []) {
		if (SKIPPED_SECTIONS.has(section.type)) continue;
		const span = spanOf(section.position.start, section.position.end.offset);

		if (section.type === 'heading') {
			const heading = cache.headings?.find((h) => h.position.start.line === span.line);
			blocks.push({ kind: 'heading', span, level: heading?.level ?? 1, text: heading?.heading ?? '' });
		} else if (section.type === 'list') {
			for (const group of topLevelItems(section, items)) {
				const block = listItemBlock(path, text, group, links, nodes.length, resolve);
				blocks.push(block);
				if (block.kind === 'node') nodes.push(block);
			}
		} else {
			blocks.push({ kind: 'context', span, head: trimSpan(text, span), children: null });
		}
	}

	return { path, name: basename(path), id: trailId(cache.frontmatter), blocks, nodes };
}

/** A top-level list item and the items nested under it. */
interface ItemGroup {
	item: ListItemCache;
	descendants: ListItemCache[];
}

function topLevelItems(section: SectionCache, items: ListItemCache[]): ItemGroup[] {
	const first = section.position.start.line;
	const last = section.position.end.line;
	const inSection = items.filter((i) => i.position.start.line >= first && i.position.start.line <= last);
	// A root's parent is the negative of the list's first line, which is 0 (not < 0) for a list on line 0,
	// so a root is an item whose parent isn't an earlier item.
	const roots = inSection.filter(
		(i) => !inSection.some((p) => p.position.start.line === i.parent && p.position.start.line < i.position.start.line),
	);

	return roots.map((item, k) => {
		const nextRootLine = roots[k + 1]?.position.start.line ?? Infinity;
		const descendants = inSection.filter(
			(i) => i.position.start.line > item.position.start.line && i.position.start.line < nextRootLine,
		);
		return { item, descendants };
	});
}

function listItemBlock(
	path: string,
	text: string,
	{ item, descendants }: ItemGroup,
	links: LinkCache[],
	nodeIndex: number,
	resolve: LinkResolver,
): TrailBlock {
	const itemStart = lineStart(item.position.start);
	const itemEnd = Math.max(item.position.end.offset, ...descendants.map((d) => d.position.end.offset));
	const span: Span = { start: itemStart, end: itemEnd, line: item.position.start.line };

	const firstChild = descendants[0];
	const headEnd = firstChild ? lineStart(firstChild.position.start) : itemEnd;
	const children = firstChild
		? trimSpan(text, spanOf(firstChild.position.start, itemEnd, true))
		: null;

	const link = links.find(
		(l) => l.position.start.line === span.line && l.position.start.offset >= itemStart,
	);
	if (link && startsWithLink(text.slice(itemStart, link.position.start.offset))) {
		const head = trimSpan(text, { start: link.position.end.offset, end: headEnd, line: span.line });
		return { kind: 'node', span, index: nodeIndex, target: nodeTarget(path, link, resolve), head, children };
	}

	const lineText = text.slice(itemStart, headEnd);
	const parts: BlockParts = {
		head: trimSpan(text, { start: itemStart + (listMarkerLength(lineText) ?? 0), end: headEnd, line: span.line }),
		children,
	};
	return { kind: 'context', span, ...parts };
}

function nodeTarget(sourcePath: string, link: LinkCache, resolve: LinkResolver): NodeTarget {
	const hash = link.link.indexOf('#');
	const linkpath = hash < 0 ? link.link : link.link.slice(0, hash);
	const subpath = hash < 0 ? null : link.link.slice(hash);
	return {
		linkpath,
		subpath,
		label: link.displayText || link.link,
		resolvedPath: resolveLinkpath(linkpath, sourcePath, resolve),
	};
}

/** Tries the link as written, then URL-decoded (Markdown links encode spaces as `%20`). */
function resolveLinkpath(linkpath: string, sourcePath: string, resolve: LinkResolver): string | null {
	if (linkpath === '') return sourcePath; // [[#Heading]] points into the trail itself
	const direct = resolve(linkpath, sourcePath);
	if (direct) return direct;
	try {
		const decoded = decodeURIComponent(linkpath);
		return decoded === linkpath ? null : resolve(decoded, sourcePath);
	} catch {
		return null;
	}
}

function byLine(a: ListItemCache, b: ListItemCache): number {
	return a.position.start.line - b.position.start.line;
}

function lineStart(loc: Loc): number {
	return loc.offset - loc.col;
}

function spanOf(start: Loc, end: number, fromLineStart = false): Span {
	return { start: fromLineStart ? lineStart(start) : start.offset, end, line: start.line };
}

/** Drops surrounding whitespace from a span; null if nothing is left. Keeps indentation of a line-start span. */
function trimSpan(text: string, span: Span): Span | null {
	let { start, end } = span;
	const keepIndent = start === 0 || text[start - 1] === '\n';
	if (!keepIndent) while (start < end && /\s/.test(text[start] ?? '')) start++;
	while (end > start && /\s/.test(text[end - 1] ?? '')) end--;
	if (text.slice(start, end).trim() === '') return null;
	return { start, end, line: span.line + countNewlines(text, span.start, start) };
}

function countNewlines(text: string, from: number, to: number): number {
	let n = 0;
	for (let i = from; i < to; i++) if (text[i] === '\n') n++;
	return n;
}

function basename(path: string): string {
	const file = path.slice(path.lastIndexOf('/') + 1);
	return file.endsWith('.md') ? file.slice(0, -3) : file;
}
