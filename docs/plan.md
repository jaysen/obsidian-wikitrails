# Wiki trails: plan

What to do next. Decisions are in [design.md](design.md); parked ideas are in [ideas.md](ideas.md). Update this file in place as steps are done; Git keeps the history.

## 1. Test before you build

Write three trails by hand in `wikitrails-test-vault/`, using the convention in [design.md](design.md). Record each problem that you find. These problems are the requirements for the plugin.

- [x] Create `wikitrails-test-vault/` with a few real notes (see `wikitrails-test-vault/README.md`)
- [ ] Trail 1: *How wiki trails came together*: basic convention (drafted; walk it by hand)
- [ ] Trail 2: *Hypertext history (draft)*: edge cases (drafted; walk it by hand)
- [ ] Trail 3: *WikiTrails Example*: long trail, sub-trail cycle (drafted; walk it by hand)
- [ ] Friction log (below)

### Friction log

Add one line for each point where the convention gets in the way. Each entry has a suggested default; move it into [design.md](design.md) once it holds up.

- **Task items.** design.md doesn't say whether `- [ ] [[X]]` is a node (trail 2, *Wikipedia*). CLAUDE.md's marker pattern allows `[ ]`. *Default: it's a node; the checkbox is part of the marker.*
- **Broken links.** design.md doesn't say whether a link to a note that doesn't exist is a node (trail 2, *Hypertext Editing System*). *Default: it's a node, marked as unresolved in the timeline. Walking or clicking to it behaves like any unresolved link in Obsidian: it creates the note.*
- **Same note, different heading or block.** `[[Ted Nelson]]` and `[[Ted Nelson#Transclusion]]` are both nodes on trail 2; so are `[[As We May Think]]` and `[[As We May Think#Associative trails]]`. Is that a repeated node? Links open questions 2 and 3 in [ideas.md](ideas.md). *Default: each is its own node; the walk position is the node index, not the note, so repeats are unambiguous while walking. Arriving at the note from outside picks the first occurrence.*
- **Sub-trail cycles.** Trail 1 links to trail 3 (*WikiTrails Example*), and trail 3's last node links back to trail 1. Harmless while a sub-trail is one stop; a problem once the walk goes into sub-trails. *Default: treat sub-trails as ordinary nodes for now; if the walk ever descends, stop at a trail already on the stack.*

## 2. Housekeeping

- [ ] Check the plugin ID in `manifest.json`
- [ ] Choose a licence (GPL-3.0 suggested; `LICENSE` is still the sample template's)

## 3. Plan the code

From the friction log and the v0 scope in [design.md](design.md). The first sprint builds the sidebar from [sidebar-design-2.md](sidebar-design-2.md) (timeline) in place of the v0 node list.

## 4. Open items

- **Scroll mode setting** (Edge or Center): on `feat/scroll-context-setting`. Try both, keep one, drop the setting.
- **Scroll by a share of the view:** on `backup/scroll-context-geometry`, if very tall steps need it.
- **Rail badge grows over text** when the Focus size setting is raised: make the Rail gutter use `--wt-marker-max`.
- **Settings tab, custom trail marker:** not needed yet.
