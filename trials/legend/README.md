# Legend · fetch rate

Can an agent act on the evaluation keys from their legend lines alone? The
**fetch rate** measures it. Across a set of tasks, it is the share where the
agent asked some key for `source` or `markdown` before its first ask that
answered the task. Each task's `answeredBy` lists the keys whose successful ask
counts as an answer. The count comes from receipts: `asked` on the conversation
arc, ordered by when each receipt was written. The transcript is never read.
`fetch-rate.ts` does the counting, and `test/legend.test.ts` checks it offline.

| File | What it is |
|---|---|
| `tasks.json` | The task set: 8 read-only tasks over the default desk home |
| `run.ts` | Runs each task in a fresh codemode session that holds only `home`, then prints one line per task and the rate |
| `keys.ts` | The keys folder for one arm. `before` swaps in the meanings from `before/`, and `after` uses `keys/` as it is |
| `before/` | Every evaluation key's `meaning.md` as it was before brief 5b |
| `lines.ts` | Prints each arm's legend lines as H3 renders them |
| `fetch-rate.ts` | The counter |

## Real-model measurement: not run

**This command uses the real model and costs money. Ask the human first.**
It uses arc-object's `src/model.ts` (GPT-6.1 Sol through the openai-codex
subscription in `~/.pi/agent/auth.json`) at its default thinking level.

```sh
cd eval-desk    # arc-object checked out beside it, npm install done
node --disable-warning=ExperimentalWarning trials/legend/run.ts --arm before --repeat 3 --out trials/legend/before.jsonl
node --disable-warning=ExperimentalWarning trials/legend/run.ts --arm after  --repeat 3 --out trials/legend/after.jsonl
```

That makes 48 sessions: 8 tasks × 3 repeats × 2 arms. The last line of each
file is `{arm, model, tasks, fetched, answered, rate}`. Before the run, the
rate is **unknown**.

To check the plumbing offline first, add `--faux`. Every session then answers
"done" without asking anything, and the rate is 0 over 8 unanswered tasks.

## Known gap: arc_hold in codemode

In codemode, a script gets `arc_hold`'s structured output, `{held, added,
unknown}`. It does not get the rendered arcs and legend lines. The
`working_set` section keeps the version it first sent. So an agent that holds
only `home` and then holds an evaluation arc never sees that arc's legend lines
through the hold. It sees them only through `find`, either `{view:"arc", id}`
(each key with its `line`) or `{query}` (matching keys with their lines). A
model that doesn't think of `find` may fetch `markdown` instead. That fetch
would count against the legend, but the legend never reached the model. Read
the real-model rate with this in mind. Fixing it is a core change in
arc-object's `src/harness/extension.ts`.
