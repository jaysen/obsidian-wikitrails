import { describe, expect, it } from 'vitest';
import { childrenMarkdown, headMarkdown } from './block-markdown';
import { extractTrail } from './extract';
import { fakeCache } from './testing/fake-cache';
import { loadTestTrail } from './testing/test-vault';
import type { ContextBlock, Trail } from './types';

const labels = (trail: Trail) => trail.nodes.map((n) => n.target.label);
const kinds = (trail: Trail) => trail.blocks.map((b) => b.kind);

describe('trail 1: How wiki trails came together', () => {
	const { trail, text } = loadTestTrail('trails/How wiki trails came together.md');

	it('reads the name and id', () => {
		expect(trail.name).toBe('How wiki trails came together');
		expect(trail.id).toBe('fec09cb7-4339-48be-b599-6c39e90bc587');
	});

	it('finds the seven nodes in order', () => {
		expect(labels(trail)).toEqual([
			'conversation-trails',
			'WikiTrails PriorArt',
			'As We May Think',
			'Federated Wiki',
			'WikiTrails Idea',
			'Obsidian WikiTrails Plugin',
			'WikiTrails Example',
		]);
		expect(trail.nodes.map((n) => n.index)).toEqual([0, 1, 2, 3, 4, 5, 6]);
	});

	it('keeps context-notes in line between the nodes', () => {
		expect(kinds(trail)).toEqual([
			'context', // intro
			'node',
			'context', // the discussion turned to prior art
			'node',
			'node',
			'context', // From the earliest to the latest
			'node',
			'context', // Trails need the same features
			'node',
			'node',
			'node',
			'context', // outro
		]);
	});

	it('splits the intro into its line and its nested bullets', () => {
		const intro = trail.blocks[0] as ContextBlock;
		expect(headMarkdown(text, intro)).toBe('How the wiki trails idea came together, from a lost chat log to a plugin.');
		expect(childrenMarkdown(text, intro)).toBe('- the chat log is in the [[Claude]] chat history');
	});

	it('gives a node its node-context, without the separator', () => {
		const first = trail.nodes[0]!;
		expect(headMarkdown(text, first)).toMatch(/^Start here\. Chat logs/);
		expect(first.children).toBeNull();
	});

	it('keeps nested bullets with their node, dedented', () => {
		const idea = trail.nodes[4]!;
		expect(headMarkdown(text, idea)).toBe('It comes together:');
		expect(childrenMarkdown(text, idea)?.split('\n')).toEqual([
			'- nodes are the pages on the trail',
			'- context-notes are the notes around and in-between',
			'- pages hold conclusions, trails hold the reasoning between them.',
			'- The "publish the process" angle is from [[Working with the garage door up]].',
		]);
	});

	it('resolves every node', () => {
		expect(trail.nodes.every((n) => n.target.resolvedPath !== null)).toBe(true);
		expect(trail.nodes[6]?.target.resolvedPath).toBe('trails/WikiTrails Example.md');
	});
});

describe('trail 2: Hypertext history (draft), edge cases', () => {
	const { trail, text } = loadTestTrail('trails/Hypertext history (draft).md');

	it('finds the nine nodes from test-vault/README.md', () => {
		expect(trail.nodes.map((n) => [n.target.linkpath, n.target.subpath])).toEqual([
			['As We May Think', null],
			['Ted Nelson', null],
			['Ted Nelson', '#Transclusion'],
			['Engelbart NLS', null],
			['../notes/World%20Wide%20Web.md', null],
			['Wikipedia', null],
			['As We May Think', '#Associative trails'],
			['Hypertext Editing System', null],
			['WikiTrails Example', null],
		]);
	});

	it('treats the bold link, the embed, the "Read …" item and the URL as context-notes', () => {
		const contextHeads = trail.blocks
			.filter((b): b is ContextBlock => b.kind === 'context')
			.map((b) => headMarkdown(text, b));
		expect(contextHeads).toEqual([
			'Where links came from, from Bush to the web. This intro is a paragraph, not a bullet.',
			'Read [[Transclusion]] later, it matters for "point, don\'t copy".',
			'The ideas met hardware in the 60s. This paragraph sits between two nodes.',
			'**[[HyperCard]]** - links for everyone, on a Mac.',
			'![[HyperCard]]',
			'https://en.wikipedia.org/wiki/Hypertext - a web link, for reference.',
			'Where to go from here: the gap between Bush\'s trails and today\'s links is what wiki trails tries to fill.',
		]);
	});

	it('turns headings into dividers', () => {
		const headings = trail.blocks.filter((b) => b.kind === 'heading');
		expect(headings.map((h) => h.kind === 'heading' && h.text)).toEqual(['Ideas', 'Systems']);
	});

	it('resolves a relative, URL-encoded Markdown link', () => {
		expect(trail.nodes[4]?.target.resolvedPath).toBe('notes/World Wide Web.md');
		expect(trail.nodes[4]?.target.label).toBe('The World Wide Web');
	});

	it('keeps a broken link as a node, unresolved', () => {
		expect(trail.nodes[7]?.target.resolvedPath).toBeNull();
	});

	it('keeps a task box out of the node-context', () => {
		expect(headMarkdown(text, trail.nodes[5]!)).toBe('still to read properly.');
	});

	it('keeps a nested link as node-context, not a node', () => {
		expect(childrenMarkdown(text, trail.nodes[1]!)).toBe(
			'- [[Project Xanadu]] was his never-finished system. Worth a side trip.',
		);
	});
});

describe('trail 3: WikiTrails Example', () => {
	const { trail } = loadTestTrail('trails/WikiTrails Example.md');

	it('finds the fifteen nodes', () => {
		expect(trail.nodes).toHaveLength(15);
		expect(trail.nodes[11]?.target).toMatchObject({ linkpath: 'Evergreen notes', subpath: '#^core' });
		expect(trail.nodes[14]?.target.resolvedPath).toBe('trails/How wiki trails came together.md');
	});
});

describe('extractTrail', () => {
	it('handles a trail with no nodes', () => {
		const text = '---\ntype: trail\n---\nJust an intro.\n';
		const trail = extractTrail('t.md', text, fakeCache(text), () => null);
		expect(trail.nodes).toEqual([]);
		expect(kinds(trail)).toEqual(['context']);
	});

	it('points a same-note heading link at the trail itself', () => {
		const text = '- [[#Later]] see below\n';
		const trail = extractTrail('t.md', text, fakeCache(text), () => null);
		expect(trail.nodes[0]?.target.resolvedPath).toBe('t.md');
	});
});
