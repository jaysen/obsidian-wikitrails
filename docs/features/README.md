# Wiki trails: features

Dec 8, 2026 · What's built, and how it behaves. Decisions are in [design.md](../design.md), the sidebar's design in [sidebar-design-2.md](../sidebar-design-2.md), and what's next in [plan.md](../plan.md). Update a note when its feature changes.

| Feature | What it does | Code |
|---|---|---|
| [Trail model](trail-model.md) | Reads a trail note into nodes, context-notes and headings, in body order | `src/trail/` |
| [Walking a trail](walking.md) | Steps through nodes and context-notes, tracks where you are, and when you're off it | `src/trail/walk.ts`, `src/ui/trail-sidebar.ts` |
| [Timeline sidebar](timeline-sidebar.md) | The sidebar: toolbar, walk buttons, timeline, sections, other trails through the note | `src/ui/` |
| [Development](development.md) | Tests, fixtures and the test vault | `src/trail/testing/`, `wikitrails-test-vault/` |

## Commands

| Command | ID | Notes |
|---|---|---|
| **Open trail sidebar** | `open-trail-sidebar` | Also on the ribbon (route icon) |
| **Go to next step** | `next-step` | Next node or context-note. Available while the sidebar is open; bind a hotkey |
| **Go to previous step** | `previous-step` | Same |

## Not built yet

From the v0 scope in [design.md](../design.md): the **Add node** and **New trail** commands.
