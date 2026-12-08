# Test vault

Open this folder as an Obsidian vault to try trails by hand (plan step 1), and later to run the plugin. `notes/` holds ordinary notes; `trails/` holds the three trail notes. The node lists below are what the rules in `docs/design.md` say each trail should produce, so they can also serve as fixtures for node-extraction tests.

## Trail 1: How wiki trails came together

The example from `docs/design.md`, unchanged. Tests the basic convention: bullets only, node-context on the line and nested, context-notes between nodes, a bullet intro and outro.

Nodes (7): conversation-trails, WikiTrails PriorArt, As We May Think, Federated Wiki, WikiTrails Idea, Obsidian WikiTrails Plugin, WikiTrails Example (a trail note, so a sub-trail).

References: Claude (in the intro), Working with the garage door up (in node-context).

## Trail 2: Hypertext history (draft)

Edge cases, one or two per line.

| Line | Expected | Tests |
|---|---|---|
| Intro paragraph | context-note | paragraph intro, not a bullet |
| `## Ideas`, `## Systems` | sections | headings dividing a trail |
| `1. [[As We May Think]]` | node 1 | numbered item |
| `2. [[Ted Nelson]]` | node 2 | |
| `[[Project Xanadu]]` nested under it | reference | nested link (future diversion) |
| `- Read [[Transclusion]] later` | reference | item doesn't start with the link |
| `3. [[Ted Nelson#Transclusion]]` | node 3 | heading link; Ted Nelson again |
| Paragraph under `## Systems` | context-note | paragraph between nodes |
| `- [[Engelbart NLS]]` | node 4 | bullet after numbered items |
| `- **[[HyperCard]]**` | not a node | formatted link |
| `- ![[HyperCard]]` | not a node | embed |
| `- [The World Wide Web](../notes/World%20Wide%20Web.md)` | node 5 | Markdown link, relative path, encoded space |
| `- [ ] [[Wikipedia]]` | node 6 | task item |
| `- [[As We May Think#Associative trails]]` | node 7 | repeated note (also node 1) |
| `- [[Hypertext Editing System]]` | node 8 | unresolved link: no note exists |
| `- https://…` | not a node | external URL |
| `- [[WikiTrails Example]]` | node 9 | sub-trail |
| Outro paragraph | context-note | paragraph outro |

## Trail 3: WikiTrails Example

The long trail, and also the sub-trail that trails 1 and 2 link to.

Nodes (15): As We May Think, Memex, Ted Nelson, Project Xanadu, Transclusion, Engelbart NLS, HyperCard, World Wide Web, WikiWikiWeb, Wikipedia, Federated Wiki, Evergreen notes#^core (block link), Working with the garage door up, Guided tours, How wiki trails came together.

Tests: scrolling a long timeline; a deliberately long context-note; a context-note with nested bullets ("the systems that actually shipped"); a block link as a node. The last node is trail 1, which links back here as its node 7: a **sub-trail cycle**.

## Notes on more than one trail

- **As We May Think** is on all three trails, twice on trail 2. Use it to test tabs and crossroads.
- **Zettelkasten** is on no trail. Use it to test adding a note to a trail.
