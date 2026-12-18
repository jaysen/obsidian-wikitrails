# Wiki trails: Obsidian plugin

@~/Projects/obsidian-plugin-standard.md
@AGENTS.md
@docs/design.md

The standard sets the layout (`core/`, `vault/`, `ui/`, `commands/`) and the lint rules that keep its layers apart. AGENTS.md is the generic Obsidian template. Where they conflict, this file wins, then the standard, then AGENTS.md.

`docs/ideas.md` holds parked ideas. Don't build them unprompted; scope shifts as the plugin gets used.

## Rules

Where this plugin adds to the standard:

- Read links, list items and front matter from `app.metadataCache`. Never parse Markdown yourself.
  - One exception: to check that a list item *starts* with a link, test the text on that line between the list item's start and the link's start against a list-marker pattern (`-`, `*`, `+`, `1.`, optional `[ ]`, whitespace). The cache doesn't record where the marker ends. Keep this in one function, in `src/core/list-marker.ts`, unit-tested.
- Name files after the domain, not generic names like `helpers.ts`.
- Strict TypeScript and Vitest. Prefer small, functional modules; avoid classes unless the Obsidian API needs them (`Plugin`, `ItemView`).
- No runtime dependencies unless they are justified in the PR description.
