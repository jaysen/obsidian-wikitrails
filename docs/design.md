# Wiki trails design

Dec 6, 2026 · @Jaysen Naidoo · Status: draft, untested. Keep it simple and let the schema come out of use.

This file holds what has been **decided**. Parked features, future ideas and open questions are in [ideas.md](ideas.md).

## What it is

A trail is an ordered path through notes in an Obsidian vault. Each step links to a note, and the prose between steps (the **transition**) says why one note led to the next.

- Wiki trails is a **separate plugin** from the PublicTxt plugins. PublicTxt models membership (sets); trails model sequence (paths). An adapter can come later.
- Its sibling project is **conversation trails**, which has its own handoff.

## Model

- **A trail is a plain Markdown note, and its body is the source of truth.**
- **Step:** a top-level list item (numbered or bulleted) whose first link is the step's target. Steps under `##` headings still count, as long as the list item is top-level.
- **Reference:** any other link in the body. A passing mention, not a step.
- **Order:** the order the steps appear in the body. The plugin reads it from Obsidian's metadata cache, which stores links and list items with their positions.
- **Transition:** the prose between steps. Headings can divide a long trail into sections.
- **Name:** the note's title.
- **Front matter holds metadata only:** `type: trail`, `id`, `tags`, `date`, `status`, `forked_from`. It never lists the steps.
- **Trail ID:** a UUID, generated once at creation, stable through edits and renames.
- **Nodes never store trail IDs.** "Trails through this page" = the page's backlinks, filtered to trail notes.

```markdown
---
type: trail
id: 3f1c…
date: 2026-12-06T11:30+02:00
---
1. [[strangler-fig]]
   Started from the parasitism–mutualism spectrum.
   Reminded me of [[Bond]]'s framing, which I reject.

2. [[consultancy-capture]]
   Same pattern, applied to state capacity.
```

Steps: `strangler-fig`, `consultancy-capture`. `Bond` is a reference.

### Rejected

- **Ordered step list in front matter.** The order would live in two places and drift. The cache already gives links in order.
- **Trail IDs stored on nodes.** Same reason; backlinks already answer the question.
- **Content hash as trail ID.** It changes with every edit and would break every reference.
- **Numbered lists only.** The metadata cache doesn't record list type, so enforcing it would mean parsing Markdown.

## Does a plugin earn its place?

A trail note is just a note full of links. The plugin must add something a note can't:

- A walk view: previous and next step while reading a node.
- "Trails through this page" on each node: backlinks filtered to steps.

If neither gets used every week, the convention alone is enough.

## v0 scope

- **Trail detection:** a note is a trail if its front matter has `type: trail`.
- **Step extraction:** get a trail's ordered steps from the metadata cache.
- **Sidebar:** one tab per trail that runs through the active note. Each tab is a read-only list of that trail's steps; click a step to open it. Tabs won over an accordion: only one trail is ever active, so it's always clear which trail the buttons follow.
- **Walk:** previous and next buttons, always visible at the top of the sidebar, following the active tab.
- **Add step:** an "Add current note to active trail" command, bound to a hotkey. It appends a list item, the link and an empty transition line. Same job as drag and drop, less code, no mouse.
- **New trail:** a command that creates a trail note with front matter and a fresh UUID.

## Next steps

1. Write 3 trails by hand in `test-vault/` using this convention. Log every point where it gets in the way; that list is the requirements.
2. Check the plugin ID in `manifest.json` and choose a licence (GPL-3.0 suggested; `LICENSE` is still the sample template's).
