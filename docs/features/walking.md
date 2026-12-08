# Walking a trail

How the sidebar knows where you are. The pure parts are in `src/trail/walk.ts`; the state lives in the sidebar view (`src/ui/trail-sidebar.ts`).

## Walk state

| Field | Meaning |
|---|---|
| `trailPath` | The active trail: the one the dropdown shows and the buttons follow |
| `nodeIndex` | The current node, or none before the first node |
| `outline` | Show nodes only |
| `nodeSize`, `nodeContextSize`, `contextSize` | Text size presets |

The walk state is saved with Obsidian's layout, so it survives a restart. Expanded blocks and collapsed sections are not saved; they reset when the active trail changes.

## Position is an index, not a note

A note can appear on a trail more than once, so the position is the node's index. When a note opens, the walk keeps the current node if it points there, then tries the next node, then the previous, then the note's first appearance (`positionForNote`).

## Choosing the active trail

- **With an active trail, it stays active.** Opening a note that isn't on it shows **Off trail · back to N**; the link returns to the node you left.
- **Opening the trail note itself** keeps the position, so you can edit the trail and step back onto it.
- **With no active trail**, the open note decides: if it's a trail note, that trail with no current node; otherwise the first trail through it, alphabetically.
- **Switching trails** happens only through the dropdown, the other-trails list or a node click on another trail.
- **A renamed trail** is followed; **a deleted trail** clears the walk.

"Trails through this note" means trail notes with a resolved link to the note that is also one of their nodes. A link elsewhere in a trail, a reference, doesn't count.

## Transition

`transitionRange` gives the transition into a node as a range of blocks: everything after the previous node, up to and including the node itself. Before the first node it's the intro. The timeline highlights this range in place.

## Moving

- **Walk buttons and commands** step one node. With no current node, next goes to the first node.
- **Clicking a node** (its label or its badge) jumps there.
- **Opening a node** opens its resolved note, plus any heading or block, in the current tab. A broken link opens the way Obsidian does: it creates the note.
- **Arriving in a collapsed section** opens it, so the current node is never hidden.
