# Eval desk

Evaluations on Arc. A **subject** answers tasks; the platform schedules them,
records what happened, judges it and compares conditions. The same records
serve a person in the desk, an agent through `arc_ask`/`arc_run`, and the CLI.

- [configure.md](configure.md): write a definition and authorize a run
- [attempt.md](attempt.md): the saved attempt, its usage and its seals
- [briefs/](briefs/README.md): current work, hand-offs and verdicts
- [Evaluating the graders](briefs/eugene-yan-evals.md) compares Eugene Yan’s approach with the desk and identifies the next offline check.
- [FLOW-TASKS.md](FLOW-TASKS.md): multi-agent tasks through `scripts/flow`
- [archive/](archive/README.md): earlier briefs, research and audits, unchanged

## Concepts

**Subject.** What is under test: an Arc universe in a Pi session, a bare
model, or a repository pair at commits. It is whatever answers a task.

**Driver.** How a subject is run: `arc-pi` (a Pi session holding Arc
subjects), `model` (a bare model with optional inline text) or `check` (one
reviewed command in clones of eval-desk and arc-object at a commit pair). A
definition names a default driver and a condition may override it.

**Definition.** One JSON file in [universes/evaluations](../universes/evaluations):
goal, questions, references, scoring and conditions. Its filename is the
evaluation arc. Its revision is the SHA-256 of its bytes, so a change makes a
new schedule. Definitions stay files. Nothing edits them through the desk.

**Attempt.** One dispatch of a scheduled slot (question, condition, repeat):
what the subject was given, its raw answer, every provider response, the
trace and the state. It carries no score, and it is sealed when saved
([attempt.md](attempt.md)).

**Judgement.** An assessment of an attempt against a criterion. The scorer
writes the default judgement; a reviewer or a rescore adds more. Several can
disagree, and the desk reads results under one judge at a time.

**Selection.** Which records, at which snapshot, in which unit (task,
attempt, judgement), narrowed by scope, query, columns and `where`. It is
the `experiment` key's `{view:"selection"}`. Its `members` open the records
behind any number.

**Measure.** What a selection computes: `correct`, `scheduled`, `points`,
`input`, `estimated_usd` and so on. With a `baseline` and a `challenger`,
each measure carries a comparison, or a reason it has none (such as
`missing slots`). A **regression** is a task whose `correct` fell from
baseline to challenger.

**Grant.** The host's authorization to dispatch: exact scheduled IDs under
caps (`maxSessions`, `maxInputTokens`, `maxCostUsd`). For `platform`, the
grant also supplies the candidate commit pair. Asks are read-only; only a
grant runs anything.

## Two repositories

```
arc-object/   the core: an arc, its keys, ask, receipts, links, the UI server
eval-desk/    this repository: drivers, attempts, seals, judgements, the desk
```

eval-desk depends on arc-object as `file:../arc-object`, so both are checked
out side by side. [AGENTS.md](../AGENTS.md) holds the layout and the boundary.
The `platform` evaluation treats the pair as its subject: each condition names
one commit of each.

## Paths

Each path is the same call three ways. `bin/arc` runs against `ARC_DATA_DIR`.
The agent lines run inside codemode. The desk is `bin/arc ui`, and
`trials/browser/journey.mjs` walks every step below in a browser.

### Define

A definition is a file. See [configure.md](configure.md) for the fields.

- **CLI:** `bin/arc ask platform evaluationRun '{}'` for the driver, conditions and requirements; `bin/arc ask platform questions '{}'` for prompts and commands.
- **Agent:** `await tools.arc_ask({arc:"platform", key:"evaluationRun", args:{}})`, then the same for `questions`.
- **Desk:** open the evaluation, then **Details**. The definition section shows the driver, each condition with its driver and fields (`set by the grant` for an open one, such as `platform`'s `candidate`), the requirements, and every question with its command.

### Run

- **CLI:** `bin/arc ask warehouse evaluationRun '{"view":"schedule"}'`, then `bin/arc run warehouse <id> --max-sessions 1`. For `platform`: `bin/arc run platform <ids> --desk-commit <ref> --core-commit <ref>`, or `node trials/platform/run.mjs <desk-ref> <core-ref>` for baseline and one pair.
- **Agent:** `await tools.arc_run({input})` with an exact entry from `{view:"schedule"}`. The host's grant decides which IDs it accepts.
- **Desk:** **Model evals → the evaluation → Runs → Run offline · …**. That posts `/api/run` with `{action:"evaluate", arc, id, grant:{maxSessions:1}}`, which the server passes to the same command. The list then shows each slot's state, caps, input tokens and cost.

### Inspect

- **CLI:** `bin/arc ask warehouse evaluationRun '{"view":"list"}'`, `'{"id":"<id>","view":"attempt"}'`, `'{"view":"verify"}'`.
- **Agent:** the same asks through `arc_ask`, and `observation {id, snapshot}` for one record checked against a selection.
- **Desk:** **Usage** sums the selection per condition. Click an attempt's mark to open it in the inspector: the answer, its integrity mark (`Evidence ok`, `red` or `unknown` with reasons), its stats and its evidence.

### Judge

- **CLI:** `bin/arc run '{"action":"review","arc":"warehouse","attempt":"<id>","id":"<new uuid>","reviewer":"Alex","fields":{"code":"correct","count":"correct"},"note":"…"}'`. Read with `bin/arc ask warehouse judgement '{"id":"<id>"}'`.
- **Agent:** `await tools.arc_run({input:{action:"review", …}})`, or `{action:"rescore", arc, attempt, id}` to rerun the scorer on the saved answer.
- **Desk:** in the inspector, **Judgements**: the reviewer form, **Rescore saved answer** and, with one offline session allowed, **Run again**. The **Judge** menu re-reads every count under a reviewer.

### Compare

- **CLI:** `bin/arc ask platform experiment '{"view":"selection","columns":["baseline","<candidate>"],"baseline":"baseline","challenger":"<candidate>","by":["task"],"measures":["correct"]}'`. Rows with a negative `comparison.correct.difference` are the regressions (`node trials/platform/regressions.mjs <candidate>`). Ask the returned `members` with a `where` to list the attempts behind a row.
- **Agent:** the same two asks through `arc_ask`.
- **Desk:** on the evaluation's results, pick **From** and **To**. The difference shows beside them. **Regressions · n** lists the tasks that fell and opens the attempts behind each. Any column total opens its members, and each member opens in the inspector.
