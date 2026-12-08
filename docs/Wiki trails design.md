# Wiki trails design

Dec 6, 2026 · @Jaysen Naidoo

Status: draft. Nothing here has been tested yet. Keep it simple and let the schema come out of use.

## Decision: a trail is a note

- A trail is a plain Markdown note, and **its body is the source of truth**.
- The order of the trail is the order its step links appear in the body. The plugin reads that order from Obsidian's metadata cache, which stores links along with their positions.
- A transition is the prose between steps: why A led to B. Headings can divide a longer trail into sections.
- The trail's name is the note's title. The front matter holds metadata only: type: trail, `id`, `tags`, date, status, `forked_from`. It doesn't list the nodes.
- **Rejected:** an ordered node list in the front matter. That would put the order in two places, and they would drift apart. It also isn't needed, because the cache already gives the links in order. Nodes don't store trail IDs, for the same reason. A node can sit in many trails, and "trails through this page" comes from the backlinks in the metadata cache, filtered to trail notes.
- Wiki trails is a **separate plugin** from the PublicTxt plugins. PublicTxt models membership (sets), while trails model sequence (paths). An adapter between them can come later.

**Trail ID:** a UUID, generated once when the trail is created. It stays stable through edits and renames. A content hash was rejected because it changes with every edit, which would break every reference to the trail.

## Convention (v0)

- A step is a top-level numbered list item that starts with a link.
- Any other link in the body is a passing reference, not a step.

```markdown
---
type: trail
date: 2026-12-06T11:30+02:00
---
1. [[strangler-fig]]
   Started from the parasitism–mutualism spectrum.
   Reminded me of [[Bond]]'s framing, which I reject.

2. [[consultancy-capture]]
   Same pattern, applied to state capacity.
```

In this example, the steps are `strangler-fig` and `consultancy-capture`. `Bond` is only a reference.

**Timestamps (parked, not in v0):** each step could record when it was added. That gives a trail a time dimension: a chronological order alongside the narrative order, and a timeline view.

- The concern is noise. Stamps in the step line clutter the transitions, which are meant to read as prose.
- If they come back: put them in the body, either as an Obsidian `%% %%` comment (hidden when reading, but still parseable) or as an inline field like `added::`.
- Meanwhile, Git gives rough times. Add stamps only if you find you miss them.

## Parked: kinds of link

Transitions will mention pages that aren't steps. There may be three kinds of link:

- **Steps:** the path itself.
- **References:** passing mentions.
- **Branches** (maybe): places the trail looked at but didn't take.

Start with steps and references only. Add branches if writing trails by hand shows that they're real.

## Does a plugin earn its place?

A trail note is just a note full of links, so the plugin has to add something a note can't do. Candidates:

- A walk view: previous and next step while you're reading a node.
- "Trails through this page" on each node, like backlinks but filtered to steps.
- Pinning a step to a version (later).

If none of these would get used every week, the convention alone is enough.

## Interface

- **v0 sidebar:** a read-only list of the trail's steps, in order. Click a step to jump to its page.
- **v0 walk:** previous and next buttons, part of the trail sidebar and always in view at its top. When a page is in several trails, the sidebar shows one tab per trail, and the previous and next buttons follow the active tab. Tabs were chosen over an accordion because they're simpler and only one trail is ever active, so it's always clear which trail the buttons follow. Comparing trails side by side can come later.
- **v0 add step:** an "Add current note to active trail" command, bound to a hotkey. It appends the note as a step and writes the boilerplate: a list item, the link, and an empty transition to fill in. This does the same job as drag and drop, with less code and no mouse.
- **Later, drag and drop for drafting:** reordering steps, and dropping notes in from search or the file explorer.
  - Reordering a step is free while its transitions are empty. Once prose is written around a step, moving it shows a warning.
  - Dropping between two existing steps splits a transition, so it's parked for now.
- **Feature:** export a trail to an Obsidian Canvas, for free-form visualising.
- **Later:** a dedicated trail view (a timeline or canvas with drag and drop), built for trails rather than relying on Canvas.
  - Risk: each transition explains how one step leads to the next. Reordering steps breaks those transitions, and the plugin would end up rewriting your prose.
  - Open: what would this view let you do that the sidebar and Canvas can't?

## Future ideas

Claude proposed these four ideas in the design session on 6 Dec 2026. None of them is in v0.

- **Record mode (strongest bet):** you hit record and browse, and every page you open becomes a step. Afterwards you prune the steps and write the transitions. This is what the Memex originally promised, and it removes the boilerplate entirely.
- **Why-prompts:** while recording, a small inline box asks "why here?" each time you jump to a page. The transition gets captured in the moment instead of being reconstructed later.
- **Crossroads:** on any page, show where other trails went next from there. The page becomes a junction, which is how discovery in a commons could work.
- **Replay:** walk a trail like a presentation, with each transition shown between the pages. This turns a trail into something you can hand to someone else.

## Open questions, by dependency

1. **Unit:** is a step a whole page, or a heading or block inside one?
2. **Pinning and link syntax:** should a step point at `repo:path@sha` or follow the latest version? Can Obsidian render a pinned link, or does that need the plugin?
3. **Cross-repo rot:** this is the same problem as stale `metaweb/` pointers, so solve it once for both. One option is to cache the excerpt inside the trail.
4. **Weak points:** what does a trail give that a note full of links doesn't? Why did Memex-style trails never get built?
5. **Privacy:** a trail reveals the reader. What should the defaults be?

## Next step

Write 3 trails by hand using the v0 convention, and note every point where it gets in the way. That list is the requirements.
