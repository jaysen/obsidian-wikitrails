# Wiki trails: ideas and open questions

Nothing here is in v0. Decided design is in [design.md](design.md); the why is in [idea.md](idea.md).

## Open questions

In dependency order:

1. **Active trail when the note isn't in one.** "Add current note to active trail" targets the active tab, but a note that isn't in any trail has no tabs. Remember the last active trail? Prompt with a picker?
2. **Unit:** is a node a whole page, or a heading or block? (Obsidian links already allow `[[page#heading]]` and `[[page#^block]]`, so this may answer itself.)
3. **Repeated nodes:** if a note appears twice in one trail, which position do previous and next follow?
4. **Forking and merging:** if two people extend the same trail, is that a merge, or two trails linked to each other?
5. **Rot:** what happens when the notes a trail points to change or disappear? Cache an excerpt? (See pinning under Parked.)
6. **Privacy:** a trail reveals the reader more than the pages do. What should the defaults be when trails are shared?

## Parked

Decided against for v0; revisit when hand-written trails show a need.

- **Timestamps per node.** Gives a chronological order and a timeline view, but stamps clutter the prose. If they come back, use a `%% %%` comment or an `added::` inline field. Git gives rough times meanwhile.
- **Branches** as a third kind of link (places the trail looked at but didn't take). Start with nodes and references only.
- **Drag and drop for drafting:** reorder nodes, drop notes in from search or the file explorer. Reordering is free while transitions are empty; once prose is written, warn. Dropping between two nodes splits a transition, so that part is parked further.
- **Canvas export** for free-form visualising.
- **Dedicated trail view** (timeline or canvas with drag and drop). Shares drag and drop's risk: reordering breaks transitions, and the plugin ends up rewriting your prose. Open: what would it do that the sidebar and Canvas export can't?
- **Version pinning and cross-repo nodes:** a node pointing at `repo:path@sha` instead of the latest version. Same problem as stale `metaweb/` pointers, so solve both together; one option is caching the excerpt in the trail. Needs a link syntax Obsidian may not render.
- **Forking** (`forked_from` is reserved in front matter for it).
- **Diversions:** nested bullets that start with a link, read as a side trip off a node that returns to the main path. Local to the trail. In v0 they are references, so any written meanwhile show how people want them to work.
- **Sub-trails:** a node whose target is another trail note. Reusable, with its own ID. Needs no new syntax (a node can already link to a trail); open is whether the walk view goes *into* it or treats it as one stop. A diversion that grows can be extracted into a sub-trail.
- **Embeds as nodes** (`- ![[X]]`). They live in `cache.embeds`, not `cache.links`. Add if anyone misses them.
- **Mouse wheel to walk** (over the nav bar, or modifier+wheel over the timeline). Dropped, Dec 2026: hotkeys on the walk commands (e.g. Ctrl+Alt+Up/Down) do the same job. The wheel would also need throttling (trackpads send a stream of events, and each node step opens a note and adds to Back/Forward history), and plain wheel over the timeline clashes with scrolling.

## Future ideas

Proposed by Claude in the design session, 6 Dec 2026.

- **Record mode (strongest bet):** hit record and browse; every page you open becomes a node. Afterwards, prune and write transitions. This is what the Memex promised, and it removes the boilerplate.
  - **Why-prompts** (part of record mode): a small inline box asks "why here?" on each jump, capturing the transition in the moment.
- **Crossroads:** on any page, show where other trails went next. Mostly an extension of the v0 sidebar, which already lists every trail through a page and its next node.
- **Replay:** walk a trail like a presentation, showing each transition between pages. An extension of the v0 walk buttons.

## Background question

What does a trail give you that a note full of links doesn't? Why did Memex-style trails never get built? Worth a look before investing past v0. Prior art is in [idea.md](idea.md).
