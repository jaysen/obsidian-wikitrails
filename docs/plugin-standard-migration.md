# Migration: wikitrails to the plugin standard

Dec 13, 2026 · Move wikitrails to the layout in `~/Projects/obsidian-plugin-standard.md`. Delete this file once the branch is merged; git keeps it.

## Done

On `refactor/plugin-standard`, off `main`, not merged or pushed. Five commits, each passing `npm run build`, `npm run lint` and `npx vitest run` (97 tests). Files were moved with `git mv`, and no behaviour changed.

| Commit | What |
|---|---|
| `6277f53` | `src/trail/` → `src/core/`, `testing/` included |
| `8485e8c` | `vault-trails.ts`, `trail-index.ts`, `trail-note.ts` from `ui/` to `src/vault/`, with the import fixes in `ui/`, `commands/` and `main.ts` that the build needs |
| `ed83307` | Comments in `commands/index.ts` and `main.ts` point at `vault/` and `core/` |
| `f1f6cee` | ESLint: the standard's blocks for `core/` + `settings.ts`, `vault/` and `ui/` |
| `6159fc9` | CLAUDE.md imports the standard and keeps only this plugin's rules; code paths in `docs/features/` and `docs/sidebar-design-2.md` |

`newTrail` stayed whole in `vault/trail-note.ts`: it shows a `Notice` but opens no modal and draws nothing.

## To finish

1. **Check it in Obsidian.** Run `npm run build`; the test vault's plugin folder symlinks the build (`docs/features/development.md` → *Test vault*). Reload the plugin, then check:
   - the sidebar opens and walks a trail
   - the palette shows **Open trail sidebar**, **Open trail**, **Create new trail**, **Go to next step** and **Go to previous step**
   - **Create new trail** creates and opens a note

   The fixes merged on Dec 9 (`a7d2e17`) haven't been tried in Obsidian either. Check them in the same session:
   - Sidebar in a background tab, restart, run **Go to next step**: it walks.
   - At the last step, **Go to next step** isn't in the palette.
   - Display → change an option → Escape: focus returns to the Display button.
   - With `untitled trail.md` present, **Create new trail** creates `Untitled trail 1.md`.
   - Open a PDF or image a node links to: the walk moves to that node.
   - Open a note off the trail: **Off trail · back to N** shows.
2. **Merge** `refactor/plugin-standard` into `main`.
3. Delete this file.

## If the v2 standard replaces v1

The v2 draft is at `~/Projects/obsidian-plugin-standard.v2.md`. If it's copied over v1 at the same path, CLAUDE.md's import still works. The changes for this repo:

- **Lint messages:** in `eslint.config.mts`, change the `obsidian` path message and `NO_VAULT` to v2's wording ("core/ and settings.ts are pure…"). The rules stay the same.
- No files move.

## Left as is

- **AGENTS.md** is the generic Obsidian template, and its example layout (`utils/helpers.ts`, one file per command) contradicts the standard. CLAUDE.md says the standard wins. Trim that block if it keeps misleading agents.
