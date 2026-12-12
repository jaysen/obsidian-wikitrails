/**
 * Test support only. Builds a `CachedMetadata` shaped like Obsidian's from a
 * small subset of Markdown (front matter, headings, paragraphs, lists,
 * wikilinks and Markdown links), so extraction can be tested against the
 * trails in test-vault/ without running Obsidian. Not used by the plugin.
 */
import type { CachedMetadata, EmbedCache, HeadingCache, LinkCache, ListItemCache, Loc, SectionCache } from 'obsidian';
import { listMarkerLength } from '../list-marker';

const LINK = /(!?)\[\[([^\]]+?)\]\]|(!?)\[([^\]]*)\]\(([^)\s]+)\)/g;
const HEADING = /^(#{1,6})[ \t]+(.*)$/;
const TASK = /^[ \t]*(?:[-*+]|\d+[.)])[ \t]+\[(.)\]/;

export function fakeCache(text: string): CachedMetadata {
	const lines = text.split('\n');
	const starts: number[] = [];
	let offset = 0;
	for (const line of lines) {
		starts.push(offset);
		offset += line.length + 1;
	}
	const at = (line: number, col: number): Loc => ({ line, col, offset: (starts[line] ?? 0) + col });
	const endOf = (line: number): Loc => at(line, (lines[line] ?? '').length);
	const isBlank = (line: number) => (lines[line] ?? '').trim() === '';
	const isTopMarker = (line: number) => {
		const l = lines[line] ?? '';
		return !/^[ \t]/.test(l) && listMarkerLength(l) !== null;
	};
	const isHeading = (line: number) => HEADING.test(lines[line] ?? '');

	const sections: SectionCache[] = [];
	const headings: HeadingCache[] = [];
	const listItems: ListItemCache[] = [];
	const links: LinkCache[] = [];
	const embeds: EmbedCache[] = [];
	const frontmatter: Record<string, string> = {};
	const section = (type: string, from: number, to: number) =>
		sections.push({ type, position: { start: at(from, 0), end: endOf(to) } });

	let i = 0;
	if (lines[0] === '---') {
		const close = lines.indexOf('---', 1);
		for (const line of lines.slice(1, close)) {
			const m = /^(\w+):\s*(.*)$/.exec(line);
			if (m?.[1] !== undefined) frontmatter[m[1]] = m[2] ?? '';
		}
		section('yaml', 0, close);
		i = close + 1;
	}
	const bodyStart = i;

	while (i < lines.length) {
		if (isBlank(i)) {
			i++;
		} else if (isHeading(i)) {
			const m = HEADING.exec(lines[i] ?? '');
			headings.push({ heading: m?.[2] ?? '', level: m?.[1]?.length ?? 1, position: { start: at(i, 0), end: endOf(i) } });
			section('heading', i, i);
			i++;
		} else if (isTopMarker(i)) {
			let j = i;
			while (j < lines.length && !isBlank(j) && (isTopMarker(j) || /^[ \t]/.test(lines[j] ?? ''))) j++;
			const stack: { indent: number; line: number }[] = [];
			for (let k = i; k < j; k++) {
				const l = lines[k] ?? '';
				if (listMarkerLength(l) === null) continue;
				const indent = /^[ \t]*/.exec(l)?.[0].length ?? 0;
				while (stack.length > 0 && (stack[stack.length - 1]?.indent ?? 0) >= indent) stack.pop();
				const parent = stack[stack.length - 1]?.line ?? -i;
				stack.push({ indent, line: k });
				listItems.push({ parent, task: TASK.exec(l)?.[1], position: { start: at(k, indent), end: endOf(k) } });
			}
			section('list', i, j - 1);
			i = j;
		} else {
			let j = i;
			while (j < lines.length && !isBlank(j) && !isHeading(j) && !isTopMarker(j)) j++;
			section('paragraph', i, j - 1);
			i = j;
		}
	}

	for (let line = bodyStart; line < lines.length; line++) {
		for (const m of (lines[line] ?? '').matchAll(LINK)) {
			const position = { start: at(line, m.index), end: at(line, m.index + m[0].length) };
			if (m[2] !== undefined) {
				const [link = '', alias] = m[2].split('|');
				(m[1] ? embeds : links).push({ link, original: m[0], displayText: alias ?? link, position });
			} else if (m[5] !== undefined && !m[5].includes('://')) {
				(m[3] ? embeds : links).push({ link: m[5], original: m[0], displayText: m[4] ?? '', position });
			}
		}
	}

	return { frontmatter: { ...frontmatter }, sections, headings, listItems, links, embeds };
}
