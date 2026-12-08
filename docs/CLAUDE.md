# Wiki trails: Obsidian plugin

A trail is an ordered path through notes in an Obsidian vault. Each step links to a note, and transition prose between the steps explains why one note led to the next. The full design is in `docs/design.md`; read it before you change behaviour.

## Core model (decided)

- **A trail is a plain Markdown note.** Its body is the only source of truth.
- **Front matter holds metadata only:** `type: trail`, `id` (a UUID, created once and never changed), `tags`, `date`, `status`, `forked_from`. It never lists the steps.
- **A step is a top-level list item whose first child is a link.** Every other link in the body is a passing reference, not a step.
- **Step order** is the order in which steps appear in the body.
- **Transitions** are the prose between steps.
- **Nodes never store trail IDs.** To find "trails through this page", take the page's backlinks and filter them to trail notes.
- **Rule:** read links and positions from `app.metadataCache` (`links`, `listItems`, `frontmatter`). Do not parse Markdown yourself when the cache already has the information.

## v0 scope

1. Trail detection: a note is a trail if its front matter has `type: trail`.
2. Step extraction: get the ordered steps of a trail. This is a pure function and must be unit-tested.
3. Sidebar view: one tab for each trail that runs through the active note. Each tab lists that trail's steps, and clicking a step opens it.
4. Previous and next buttons at the top of the sidebar. They are always visible and follow the active tab.
5. "Add current note to active trail" command. It appends a step (list item, link and an empty transition line) to the end of the trail.
6. "New trail" command. It creates a trail note with front matter and a fresh UUID.

## Out of scope for v0

Do not build any of these:

- drag and drop
- timestamps
- Canvas export
- version pinning
- cross-repo steps
- record mode, why-prompts, crossroads, replay

## Stack and conventions

- Strict TypeScript, starting from the Obsidian sample plugin template.
- Vitest for tests.
- Keep pure logic (step extraction, trail queries) apart from Obsidian API glue, so it can be tested without Obsidian.
- Prefer small, functional, domain-named modules. Avoid classes unless the Obsidian API needs them.
- No runtime dependencies unless they are justified in the PR description.
- Use the files in `test-vault/` as fixtures. They are real trails, written by hand.

## Dev loop

- `npm run dev` builds in watch mode.
- `test-vault/.obsidian/plugins/wiki-trails` is symlinked to the build output.
- Use the Hot Reload plugin in the test vault.
