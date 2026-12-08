# Wiki trails: Obsidian plugin

@AGENTS.md
@docs/design.md

AGENTS.md is the generic Obsidian template. Where it conflicts with this file, this file wins.

`docs/ideas.md` holds parked ideas. Don't build them unprompted; scope shifts as the plugin gets used.

## Rules

- Read links, list items and front matter from `app.metadataCache`. Never parse Markdown yourself.
- Layout:

  ```text
  src/
    main.ts      # lifecycle only
    trail/       # pure logic: detection, step extraction, queries. Unit-tested.
    commands/    # add-step.ts, new-trail.ts
    ui/          # trail-sidebar.ts
  ```

- `src/trail/` must not import from `obsidian` at runtime (`import type` is fine). ESLint enforces this. Its functions take cache data as arguments and return plain values. Step extraction must be unit-tested.
- Name files after the domain, not generic names like `helpers.ts`. Add `utils/` only for genuinely generic helpers.
- Strict TypeScript and Vitest. Prefer small, functional modules; avoid classes unless the Obsidian API needs them (`Plugin`, `ItemView`).
- No runtime dependencies unless they are justified in the PR description.
