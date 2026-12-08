# Sidebar design 2: timeline

Dec 8, 2026 · Sketch, not decided; the preferred direction. Follows [sidebar-design-1.md](sidebar-design-1.md). Model terms (node, node-context, context-note, transition) are from [design.md](design.md).

## Idea

Keep design 1's walk buttons. Replace the plain node list with a **timeline**: the whole trail body in order, with context-notes in line between the nodes. You read the trail as it was written, not as a playlist.

There is no separate "why here" panel. The transition is the stretch between the previous node and the current one: the context-notes since the last node, then the current node's node-context. In the timeline that stretch is already one continuous block, so the timeline highlights it in place instead of repeating it in a panel.

## Layout

```text
┌─ How wiki trails came together ──── 3/7 ─┐
│  ◀ Prior Art          Federated Wiki ▶   │
├──────────────────────────────────────────┤
│ · How the wiki trails idea came…      >  │
│ 1 conversation-trails                 >  │
│ · the discussion turned to prior art     │
│ 2 WikiTrails PriorArt                 >  │
┃ From the earliest to the latest – note   │  ← transition: full contrast
┃ that tech tree allowed for its impl…     │
┃ 3 As We May Think                     ∨  │  ← current: accent, bold
┃   Bush named this in 1945: the Memex's   │
┃   associative trails, recorded, named…   │
│ 4 Federated Wiki                      >  │
│ · Trails need the same features as…      │
│ 5 WikiTrails Idea                     >  │
│ 6 Obsidian WikiTrails Plugin          >  │
│ 7 WikiTrails Example                  >  │
│ · what comes next:                    >  │
├─ Other trails through this note ─────────┤
│ Memex reading list   ◀ Bush · Nelson ▶   │
│ Hypertext history    ◀ Engelbart · — ▶   │
└──────────────────────────────────────────┘
```

## Rules

- **Nodes stand out.** Numbered, bold, full contrast. Clicking one opens its note.
- **The current node stands out most.** Accent colour and bold; its node-context is expanded.
- **The transition is highlighted in place.** The context-notes since the previous node and the current node's node-context are shown in full (not cut to one line), at full contrast, with an accent bar beside them. Stepping forward moves the highlight down one stretch. Before the first node, the highlight covers the intro.
- **Other context-notes are lighter.** Greyed and smaller, cut to one line. Intro and outro are context-notes, so they look the same.
- **`>` expands.** On a node it shows the node-context: the text after the link, and nested bullets. On a context-note it shows the nested bullets. Collapsed by default, except inside the transition.
- **Subs expand in place.** Nested bullets that start with a link (future diversions) and sub-trail nodes appear under their parent when expanded, indented. Read-only for now.
- **Headings** in the trail body become thin section dividers.
- **Links inside context** render as links and open on click, like references in the note.
- **Scroll follows the walk.** Each step scrolls the transition into view.

## One timeline, many trails

The timeline is dense, so it is shown for the active trail only. Every other trail through the note is one compact line, `◀ previous · next ▶` (the crossroads view, design 1 #13). Clicking a line makes that trail active and gives it the timeline.

Design 1's plain node list is the fallback: a toggle hides the context-notes for very long trails, or when you just want the outline.

## Data

Agreed Dec 8, 2026, and built.

- **Trail = blocks.** `extractTrail` (`src/trail/extract.ts`) turns a trail note into its blocks in body order: `heading`, `context` and `node`. Nodes also get their own list, in walk order. Each block holds offsets into the note's text, taken from the metadata cache; the text is sliced, never parsed.
- **Head and children.** A node or context-note is split into its first line (`head`) and its nested bullets (`children`). The collapsed view shows the head cut to one line, using CSS; expanding shows both.
- **Transition** = a range of blocks: everything after the previous node, up to and including the current node. With no current node, it's the intro.
- **Walk position** = trail path + node index, not a note, so repeated notes are unambiguous. On opening a note, the walk keeps the current node, then tries the next and the previous, then the note's first appearance.
- **Dropdown** lists the active trail, the open note (if it's a trail) and the trails through the open note.
- **The active trail sticks.** Opening a note that isn't on it shows "Off trail · back to N". The trail changes only when you pick another one. With no active trail, the open trail note or the first trail through the note becomes active.
- **Opening a trail note** shows its timeline with no current node; the intro is highlighted.
- **Last node:** the outro isn't highlighted, and ▶ is disabled.
- **Persisted** in the view's saved layout: trail, node index and the outline toggle. Which blocks are expanded is not saved; that resets when the trail changes.

## Why this over design 1

- **It shows the trail as you wrote it.** The note body is the source of truth, and the timeline reads it in that order.
- **It shows the transitions, which are the point of a trail.** You can see the reasoning before and after you, not only the current transition.
- **It shows when the convention breaks.** A line meant as a node but written as `- Read [[X]]` appears greyed among the context-notes, so you spot it without gutter markers.
- **It leads to Replay.** Stepping through the highlighted transitions is most of a presentation mode.

## Test with the hand-written trails

- Is greyed text readable in a narrow sidebar, in light and dark themes?
- Do long context-notes turn the timeline into a wall of text, or is cutting them to one line enough?
- Is the highlight enough to find your place, or does the current node need a "you are here" marker too?
- Clicking a context-note: jump to that line in the trail note for editing?
