# Wiki trails design

Dec 6, 2026 · @Jaysen Naidoo · Status: draft, untested. Keep it simple and let the schema come out of use.

This file holds what has been **decided**. Why the project exists is in [idea.md](idea.md). Parked features, future ideas and open questions are in [ideas.md](ideas.md). What to do next is in [plan.md](plan.md).

## What it is

A trail is an ordered path through notes in an Obsidian vault. Each step links to a note, and the prose between steps (the **transition**) says why one note led to the next.

- Wiki trails is a **separate plugin** from the PublicTxt plugins. PublicTxt models membership (sets); trails model sequence (paths). An adapter can come later.
- Its sibling project is **conversation trails**, which has its own handoff.

## Model

- **A trail is a plain Markdown note, and its body is the source of truth.**
- **Step:** a top-level list item (numbered or bulleted). The first link on the item's first line is the step's target. Steps under `##` headings still count, as long as the list item is top-level.
- **Transition ("why here"):** the prose indented under a step. It says why the trail came to this step from the previous one. Under step 1, it says why the trail starts here.
- **Intro:** optional text before the first step, framing the whole trail. No blank line is needed before the list.
- **Outro:** optional text after the last step. It needs one blank line (or a heading), or Markdown makes it part of the last step.
- **Reference:** any other link in the body. A passing mention, not a step.
- **Order:** the order the steps appear in the body. The plugin reads it from Obsidian's metadata cache, which stores links and list items with their positions.
- **Sections:** headings can divide a long trail.
- **Name:** the note's title.
- **Front matter holds metadata only:** `type: trail`, `id`, `tags`, `date`, `status`, `forked_from`. It never lists the steps.
- **Trail ID:** a UUID, generated once at creation, stable through edits and renames.
- **Nodes never store trail IDs.** "Trails through this page" = the page's backlinks, filtered to trail notes.

```markdown
---
type: trail
id: 7a2e…
date: 2026-12-08
status: draft
tags: [wiki-trails]
---
How the wiki trails idea came together, from a lost chat log to a plugin.
1. [[conversation-trails]]
   Start here. Chat logs kept reasoning that my notes lost. If a conversation is worth keeping as a record, so is a walk through notes.
2. [[As We May Think]]
   Bush named this in 1945: the Memex's associative trails, recorded, named and shared. The idea is old. Nobody built it.
3. [[Federated Wiki]]
   Pages that carry their fork history between sites. Trails need the same: publish, fork, cite.
4. [[WikiTrails Idea]]
   It comes together: pages hold conclusions, trails hold the reasoning between them. The "publish the process" angle is from [[Working with the garage door up]].
5. [[Obsidian WikiTrails Plugin]]
   The smallest thing that works: a trail is a note, and the plugin reads it from the metadata cache.

Next: write three more trails by hand and log the friction.
```

The steps are the five numbered links. `Working with the garage door up` is a reference. The first line is the intro; "Next:" is the outro.

### Rejected

- **Ordered step list in front matter.** The order would live in two places and drift. The cache already gives links in order.
- **Trail IDs stored on nodes.** Same reason; backlinks already answer the question.
- **Content hash as trail ID.** It changes with every edit and would break every reference.
- **Numbered lists only.** The metadata cache doesn't record list type, so enforcing it would mean parsing Markdown.
- **Transitions as paragraphs between steps.** Clearer in theory, but it needs blank lines around every step, which spreads the rendered note out.
- **Transition as "why I left" under the step it leaves.** "Why here" matches how the prose reads naturally, and matches the why-prompts idea.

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
- **Add step:** an "Add current note to active trail" command, bound to a hotkey. It appends a list item with the link, and an indented empty line for the "why here" text. Same job as drag and drop, less code, no mouse.
- **New trail:** a command that creates a trail note with front matter and a fresh UUID.
