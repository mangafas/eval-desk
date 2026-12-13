# eval-desk

Evaluations on Arc: definitions, drivers, attempts, seals and verify,
judgements, experiments and the desk page. It is a layer on
[arc-object](../arc-object), the core object: an arc, its keys, one verb
`ask`, receipts and links. Read `../arc-object/AGENTS.md` first. Its model,
its two checks per feature and its primitive budget hold here unchanged.

## The boundary

arc-object knows nothing about this repository. This repository depends on
it as the `arc-object` package (`file:../arc-object`, so a sibling checkout)
and uses only what it exports:

- `src/world.ts`: `openDesk` opens an ordinary arc world rooted here, with
  core's keys and this repository's keys linked into one folder under the
  data dir, and `syncDesk` syncs core's `home.json` then this one's, then
  turns saved judgements into arcs.
- `src/run.ts`: `deskRun` is what core's `arc_run` runs here, and
  `openDeskArc` is core's `openArc` with it. Answering sessions never get it.
- `src/cli.ts`: core's `main` over the desk world, plus `arc run`.
- `src/ui/`: the desk page, served by core's UI server as a plug-in and
  registered on `window.arcPages`.

When a change seems to need an edit in arc-object, it is a core change. Make
it there, keep it free of evaluation terms, and say in the hand-off which
export it added and why composition fell short.

## Layout

```
src/evaluation/  drivers (arc-pi, model, check), attempts, save, seals and verify,
                 judgements, the run command and offline runs
src/desk/        Python behind the evaluation keys and the desk
src/evidence/    reconciling the historical spike
src/ui/          the desk page: desk.js (catalog, runs, history), workspace.js
                 (results, usage, definition, regressions, inspector), views.js, desk.css
keys/            the evaluation keys: source.* and meaning.md
home.json        their backings, keys and populations, synced after core's
universes/       evaluation definitions (platform included), the workbench, studies, step4
evidence/        frozen, sealed published records (tracked)
trials/          browser checks (journey included), platform runs, the legend check,
                 desk studies, audits and reviews
docs/            README (concepts and paths), configure, attempt, briefs,
                 FLOW-TASKS, and archive/ for the history
bin/arc          the CLI over the desk home: sync, ask, get, ui, run
bin/desk         a fresh temporary desk home, synced and opened
```

Tests: `npm test` (faux provider, no network). Node ≥ 22.19; `.ts` runs as
is. Run `npm install` after cloning both repositories side by side.

## Version control: never raw git

Everything goes through `scripts/flow`, exactly as in arc-object:

```sh
FLOW_AGENT=<you> scripts/flow checkpoint -m "msg"
FLOW_AGENT=<you> scripts/flow land -m "one-line outcome"   # only when done and tested
scripts/flow status | sync | undo
```

Multi-agent tasks: `docs/FLOW-TASKS.md`. The eval platform briefs are in
`docs/briefs/`.
