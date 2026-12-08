# Wiki trails

A plugin for [Obsidian](https://obsidian.md) that records paths through your notes.

## What it does

### Purpose

A trail is a path through notes in an Obsidian vault. A trail shows the sequence in which you read the notes. A trail also tells why each note caused you to go to the next note.

### Trail

A trail is a usual Markdown note. The text of the note is the only source of data for the trail.

The front matter of a trail contains `type: trail`. The front matter also contains an ID and some other data. The front matter does not contain the steps.

### Steps

A step is a list item at the top level. The first link in the list item points to the note for that step.

The steps of a trail come in the sequence in which they are written in the text.

Each other link in the text is a reference. A reference is not a step.

### Transitions

A transition is the text between two steps. The transition tells why one step caused you to go to the next step.

### Example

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

This trail has two steps: `strangler-fig` and `consultancy-capture`. `Bond` is a reference.

### Relation between notes and trails

A note can be in many trails. A note does not contain data about its trails. To find the trails for a note, the plugin uses the backlinks of the note. It keeps only the backlinks from trail notes.

### Plugin functions

The plugin has a sidebar. The sidebar shows one tab for each trail that goes through the open note. Each tab shows the steps of its trail. Click a step to open its note.

The sidebar has a "Previous" button and a "Next" button. These buttons move you along the trail in the active tab.

Use the "Add step" command to add the open note to the end of the active trail.

Use the "New trail" command to make a new trail note.

## Install manually

Copy `main.js`, `manifest.json` and `styles.css` to `<Vault>/.obsidian/plugins/<plugin-id>/`. Reload Obsidian, then enable the plugin in **Settings → Community plugins**.

## Development

Requires Node.js 18 or later.

```bash
npm i          # install dependencies
npm run dev    # build in watch mode
npm run build  # production build
npm run lint   # ESLint, with Obsidian's rules
```

A GitHub Action lints every commit.

- Design decisions: [docs/design.md](docs/design.md)
- Parked ideas and open questions: [docs/ideas.md](docs/ideas.md)
- Plan: [docs/plan.md](docs/plan.md)
- Releasing, funding URLs and the template's other notes: [docs/Obsidian-template-readme.md](docs/Obsidian-template-readme.md)
- Obsidian API: <https://docs.obsidian.md>
