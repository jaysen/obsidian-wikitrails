# Development

## Commands

```bash
npm run dev     # rebuild main.js on change
npm run build   # type-check and production build
npm run lint
npm test        # Vitest
```

## Test vault

`wikitrails-test-vault/` is an Obsidian vault for trying the plugin. Its plugin folder, `.obsidian/plugins/wikitrails/`, holds symlinks to the repo's `main.js`, `manifest.json` and `styles.css`, so each build shows up there; reload the plugin (or use the Hot Reload community plugin) to load it. `.obsidian/` is ignored by git, so recreate the symlinks after a fresh clone:

```bash
cd wikitrails-test-vault/.obsidian/plugins/wikitrails
for f in main.js manifest.json styles.css; do ln -sfn "../../../../$f" "$f"; done
```

Edit the vault freely: the tests don't read it.

## Tests

The tests in `src/trail/` run without Obsidian:

- **`testing/fake-cache.ts`** builds a `CachedMetadata` from the small subset of Markdown the fixtures use. It follows Obsidian's shapes, including the `parent` quirk described in [trail-model.md](trail-model.md), but it is not Obsidian's parser. A difference from the real cache shows up in the vault, not in the tests.
- **`testing/fixtures/`** holds frozen copies of the three test-vault trails as first written. `testing/test-vault.ts` loads them and resolves links against a fixed list of the vault's notes.

To test a new case, add a fixture, rather than editing the vault trails the existing tests rely on.
