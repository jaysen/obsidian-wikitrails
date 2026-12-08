/**
 * The trail model the sidebar works from. Plain values only: built from the
 * metadata cache by {@link extractTrail}, with no Obsidian objects inside.
 * Terms (node, node-context, context-note, transition) are from docs/design.md.
 */

/** A stretch of the trail note's text, as character offsets (end exclusive). */
export interface Span {
	start: number;
	end: number;
	/** 0-based line of `start`. */
	line: number;
}

/** Where a node points. */
export interface NodeTarget {
	/** The link as written, minus any `#heading` or `#^block`. */
	linkpath: string;
	/** `#Heading` or `#^block`, if the link has one. */
	subpath: string | null;
	/** What to call the node in the sidebar. */
	label: string;
	/** Vault path of the target note, or null if the link is broken. */
	resolvedPath: string | null;
}

/**
 * A list item or paragraph split into its first line (`head`) and the bullets
 * nested under it (`children`). The sidebar shows `head` cut to one line
 * and reveals the rest when the block is expanded.
 */
export interface BlockParts {
	/** For a node: the text after the link. For a context-note: the item without its marker, or the whole paragraph. */
	head: Span | null;
	/** Nested bullets. */
	children: Span | null;
}

export interface HeadingBlock {
	kind: 'heading';
	span: Span;
	level: number;
	text: string;
}

/** Anything in the body that isn't a node or a heading: intro, outro and the notes between nodes. */
export interface ContextBlock extends BlockParts {
	kind: 'context';
	span: Span;
}

/** A top-level list item that starts with a link. Its head and children are its node-context. */
export interface NodeBlock extends BlockParts {
	kind: 'node';
	span: Span;
	/** 0-based position on the walk. */
	index: number;
	target: NodeTarget;
}

export type TrailBlock = HeadingBlock | ContextBlock | NodeBlock;

export interface Trail {
	/** Vault path of the trail note. */
	path: string;
	/** The note's title. */
	name: string;
	/** Front matter `id`, if set. */
	id: string | null;
	/** The whole body in order: the timeline. */
	blocks: TrailBlock[];
	/** The node blocks again, in walk order. */
	nodes: NodeBlock[];
}

/** Finds the note a link points to, or null. The UI passes one in that wraps `getFirstLinkpathDest`. */
export type LinkResolver = (linkpath: string, sourcePath: string) => string | null;
