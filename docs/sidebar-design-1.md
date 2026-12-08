# Sidebar design 1: trail features and UI/UX brainstorm

Dec 8, 2026 · Brainstorm, not decided. Builds on [design.md](design.md) and [ideas.md](ideas.md). The timeline variant is in [sidebar-design-2.md](sidebar-design-2.md).

The ideas are grouped by the three things the plugin has to do: walk a trail, make one, and find one.

## Walking a trail

**1. Show the transition, not just the buttons.** v0 has previous/next buttons and a node list, but the transition is where the value is. The top of the sidebar shows the "why here" text for the current node:

```text
┌─ How wiki trails came together ──── 3/7 ─┐
│  ◀ Prior Art          Federated Wiki ▶   │
├──────────────────────────────────────────┤
│ WHY HERE                                 │
│ From the earliest to the latest – note   │
│ that tech tree allowed for its impl…     │
│ — Bush named this in 1945: the Memex's   │
│ associative trails…                      │
├──────────────────────────────────────────┤
│  1 conversation-trails                   │
│  2 WikiTrails PriorArt                   │
│ ▸3 As We May Think        ← you are here │
│  4 Federated Wiki                        │
│  …                                       │
└──────────────────────────────────────────┘
```

Without this panel, a walk is just a playlist.

**2. In-note trail bar.** A thin bar at the top of the open note: `Trail: How wiki trails… · 3/7 · ◀ ▶`. It sits with the content, works on mobile (where sidebars are awkward), and is the natural base for Replay later. It could become the main walk UI, with the sidebar as the overview.

**3. Keep your place when you leave the trail.** Following a reference link off the trail shouldn't lose your position. The sidebar shows "Off trail · back to 3 *As We May Think*" until you return. The walk position (trail + index) is stored as state, not worked out from the active note. That also mostly answers open question 3 (repeated nodes):

- Inside a walk, the position is the index, so a repeated note is unambiguous.
- Arriving from outside, pick the first occurrence and show "also at 6".

**4. Hover preview on next.** Hovering ▶ shows Obsidian's page preview plus the next transition.

**5. Hotkey commands for previous/next.** Next to "add node" in v0.

## Making a trail

**6. Separate the trail you walk from the trail you draft.** Answers open question 1. The *walk trail* follows the sidebar tab. The *draft trail* is sticky: the last trail you added to, shown in the status bar (`✎ How wiki trails…`); click it to pick another. "Add current note" always targets the draft trail, so it works on notes that aren't in any trail yet.

**7. "Add recent path" (light record mode).** The plugin keeps an in-memory list of the last N notes you opened. A command shows them as a checklist in order; tick the ones to keep and they're appended as nodes. Most of record mode's "capture the path you actually took", with no recording state, no prompts while browsing, and nothing written until you choose.

**8. Insert after the current node, as well as append.** While walking at node 3, "Insert current note after node 3" puts the bullet in place, with the cursor ready for the transition.

**9. Node markers in the trail note.** The convention fails silently: `- Read [[X]]` or `- **[[X]]**` quietly isn't a node. An editor decoration fixes this:

- A computed number in the gutter on each node line (numbering without numbered lists).
- A faint "not a node" hint on list items that look as if they were meant to be nodes.

**10. Turn an almost-node into a node.** A quick fix on hinted lines (`- Read [[X]] later` → `- [[X]] Read later`).

**11. Trail from an existing note.** "New trail from links in this note" turns a map of content or reading list into a trail: each top-level link becomes a node and the surrounding text stays as context-notes.

## Finding trails

**12. Too many tabs.** Tabs work for one to three trails. Past about three, switch to a dropdown. Let one trail be pinned so it doesn't change when you open a note it doesn't pass through.

**13. Crossroads in the node list.** Each tab already knows the previous and next nodes, so a compact line per trail, `◀ Prior Art · Federated Wiki ▶`, is the crossroads view.

**14. Let Obsidian Bases list the trails.** Front matter already has `type`, `status`, `date` and `tags`, so a list of all trails is a core Bases query. Ship an example `.base` file instead of building an index view.

**15. Trail health check.** A command that reports broken node links, nodes with empty transitions, repeated nodes and almost-nodes. Useful before sharing a trail (open question 5, rot).

## Interaction rules

- **The plugin only appends or inserts lines; it never rewrites your prose.** This is also why drag-to-reorder stays parked.
- **Everything can be done from the keyboard.** Walk, add, insert and switch trail all have commands.
- **The sidebar is optional.** If the in-note bar (2) and status bar (6) cover daily use, the sidebar is the overview.

## Picks for after v0

1. **#1 Transition panel.** Where trails get their value, and cheap.
2. **#6 Separate walk and draft trails.** Resolves open question 1.
3. **#9 Node markers.** Fixes the silent-failure risk and helps with the hand-written trail test.
4. **#7 Add recent path.** Most of record mode for a fraction of the work.
