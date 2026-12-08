---
trail: wiki-trails
type: handoff
date: 2026-12-06T15:30+02:00
status: active (update in place; Git keeps history)
previous: none
related: [docs/design.md, CLAUDE.md, conversation-trails handoff, PublicTxt session brief]
---

# Wiki trails: active handoff

Wiki trails is a standalone Obsidian plugin. A trail is a recorded path through notes, and the prose between its steps says why each step led to the next. It is the sibling of **conversation trails**, which has its own handoff.

Wiki trails is kept separate from the PublicTxt plugins:

- PublicTxt models membership, as sets.
- Trails model sequence, as paths.
- An adapter between the two can come later.

## Where we are

The design session ran on 6 December 2026. The full design is in `docs/design.md`, and the Claude Doc "Wiki trails design" is the source for it. What was decided:

- **A trail is a plain note, and its body is the source of truth.** Steps are top-level list items that start with a link. Other links are references.
- **Transition** is the term for the prose between steps. It replaces "connective tissue".
- **Front matter holds metadata only.** The ID is a UUID, not a content hash, because a hash would change every time the note is edited.
- **Notes don't store trail IDs.** The metadata cache provides backlinks, filtered to trail notes.
- **The v0 interface** is a sidebar with one tab per trail, plus previous and next buttons at the top. Tabs won over an accordion because only one trail is ever active.
- **Adding steps in v0** is a hotkey command, not drag and drop.
- **Parked:**
  - drag and drop for drafting, which warns before reordering once a transition has been written
  - Canvas export, as a feature
  - a dedicated trail view
  - timestamps, which add noise and which Git covers roughly
- **Future ideas, proposed by Claude:** record mode (the strongest bet), why-prompts, crossroads and replay.

## Before coding

1. Write 3 trails by hand in `test-vault/` and keep a log of friction points.
2. Settle whether steps under `##` headings still count as steps. The current lean is yes, as long as the step is a top-level list item.
3. Choose where the repo lives (`publictxt/` or `jaysen/`), check the plugin ID, and choose a licence (GPL-3.0 is suggested).

## Open questions

These are listed in dependency order:

1. Is a step a whole page, or a heading or block within a page?
2. Should a step be pinned to a version, or follow the latest? What link syntax would pinning need?
3. How do we handle cross-repo rot? This is the same problem as stale `metaweb/` pointers.
4. What does a trail give you that a note full of links doesn't? Why did Memex-style trails never get built?
5. What should the privacy defaults be?

## Guidance for the session

- Be concise, critical and evidence-first.
- Start with the smallest thing that works, and let the schema emerge from use.
