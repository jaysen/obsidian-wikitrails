# Wiki trails: Obsidian plugin

@AGENTS.md
@docs/design.md

AGENTS.md is the generic Obsidian template. Where it conflicts with this file, this file wins.

`docs/ideas.md` holds parked ideas. Don't build them unprompted; scope shifts as the plugin gets used.

## Rules

- Read links, list items and front matter from `app.metadataCache`. Never parse Markdown yourself.
  - One exception: to check that a list item *starts* with a link, test the text on that line between the list item's start and the link's start against a list-marker pattern (`-`, `*`, `+`, `1.`, optional `[ ]`, whitespace). The cache doesn't record where the marker ends. Keep this in one function in `src/trail/`, unit-tested.
- Layout:

  ```text
  src/
    main.ts      # lifecycle only
    trail/       # pure logic: detection, node extraction, queries. Unit-tested.
    commands/    # add-node.ts, new-trail.ts
    ui/          # trail-sidebar.ts
  ```

- `src/trail/` must not import from `obsidian` at runtime (`import type` is fine). ESLint enforces this. Its functions take cache data as arguments and return plain values. Node extraction must be unit-tested.
- Name files after the domain, not generic names like `helpers.ts`. Add `utils/` only for genuinely generic helpers.
- Strict TypeScript and Vitest. Prefer small, functional modules; avoid classes unless the Obsidian API needs them (`Plugin`, `ItemView`).
- No runtime dependencies unless they are justified in the PR description.
