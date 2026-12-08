# Trail model

How a trail note becomes the data the sidebar draws. Pure logic in `src/trail/`, with no Obsidian imports at runtime, and unit-tested.

## Detection

A note is a trail if its front matter has `type: trail` (`detection.ts`). The front matter `id` is read when present.

## Blocks

`extractTrail` (`extract.ts`) walks the note's sections from the metadata cache and returns its **blocks** in body order:

- **`heading`:** a heading, with its level and text.
- **`node`:** a top-level list item that starts with a link. It has a walk `index` (0-based) and a `target`: the link path, any `#heading` or `#^block`, a label, and the resolved note path (or `null` if the link is broken).
- **`context`:** everything else: loose list items, paragraphs, callouts, the intro and the outro.

`trail.nodes` lists the node blocks again, in walk order.

Each node and context block is split into a **head** (its first line: for a node, the text after the link) and **children** (the bullets nested under it). The sidebar shows the head cut to one line and the children when expanded.

All positions are character offsets into the note's text, taken from the cache. The text is sliced, never parsed. The only text touches are:

- **The list marker test** (`list-marker.ts`): `-`, `*`, `+`, `1.` or `1)`, optionally followed by a task box. It decides whether an item starts with its link, and where a context-note's text begins.
- **The separator after a node's link:** a leading `-`, `–`, `—` or `:` is dropped, so `[[X]] - why` shows "why" (`block-markdown.ts`).
- **Dedenting nested bullets**, so they render as a list of their own.

## Edge cases

From the friction log in [plan.md](../plan.md) and trail 2 in the test vault:

| Written as | Becomes |
|---|---|
| `- [ ] [[X]]` (task) | A node; the checkbox is part of the marker |
| `- [[Missing note]]` | A node, marked unresolved; opening it creates the note |
| `[[X]]` and `[[X#Heading]]` on one trail | Two nodes; the walk position tells them apart |
| `[[#Heading]]` | A node pointing to the trail note itself |
| `- [Name](../notes/Name%20Here.md)` | A node; the URL-encoded path is tried decoded as well |
| `- Read [[X]] later`, `- **[[X]]**`, `- ![[X]]`, a bare URL | Context-notes |
| A link nested under another item | Part of that item's children |
| A trail note as a node | An ordinary node (sub-trails are parked in [ideas.md](../ideas.md)) |

One cache quirk: a top-level list item's `parent` is the negative of the list's first line, which is `0`, not negative, for a list on line 0. Roots are detected as items whose parent isn't an earlier item.

## Sections

`sections.ts` works out a heading's section: everything up to the next heading of the same or a higher level. It also counts the nodes in a section and finds the sections that contain a block.
