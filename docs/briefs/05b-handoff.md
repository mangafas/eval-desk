# 5b · Hand-off

Task `p5b`, harness `claude-code`, model Claude Opus 5.5. arc-object is
unchanged (the sibling checkout, `../arc-object`).

## 1. Checks

### 1. `npm test` passes, including `test/legend.test.ts`: pass

```
$ npm test
...
ok 1 - every evaluation key's H3 legend line names an argument and the answer's shape
ok 2 - the fetch counter tells a session that fetched first from one that didn't, from receipts
ok 3 - a fresh agent holding only home acts from legend lines alone and fetches nothing
...
1..55
# tests 55
# pass 54
# fail 0
# skipped 1
```

The skip comes from before this brief. `test/judgement.test.ts:47` is
`skip: !existsSync(energy)`, and that local Energy file is missing on this
machine.

### 2. Fresh-agent check, scripted: pass

`node --disable-warning=ExperimentalWarning --test test/legend.test.ts`, test 3.

A codemode session from `openDeskArc` (so `arc_run` is offered) runs on the
faux provider in a fresh desk home. It holds only `home`, and the test asserts
that its `working_set` section is `home: find`. It runs two scripts:

1. `find {key:"evaluation"}`, then `find {view:"arc", id}` for each result,
   which returns each key's legend `line`. The test asserts that these lines
   equal `legendLine()`, which is what H3 renders.
2. A script written from those lines only. For each evaluation it calls
   `experiment {view:"selection"}`, then
   `{view:"selection", baseline, challenger, measures:["correct","input"], by:[]}`.
   It keeps the comparisons whose `correct.difference` is 0 and picks the
   largest `|input.difference|`. Then it calls `by:["task"]`, then
   `{columns, by:[…,"id"], measures:["input"], where:{task}}`, picks the
   attempt with the most input, and calls `observation {id, snapshot}`. It
   returns the selection.

What it asserts:

- The result is `energyTransfer`, broad vs selective, input difference
  −63426 at equal correct. The worst case is task `volatility`, attempt
  `transfer-1-volatility-broad-2` (status `correct`, input 34016). The
  returned selection, asked again on `experiment`, returns `ok` with that
  attempt in its rows.
- From receipts, via `countTask` over `asked` on the conversation arc: every
  ask is `ok`, and the keys asked are exactly `{find, experiment, observation}`.
  `answered: true`, `fetched: false`, `fetches: []`.
- Every argument the second script passes to a key (`find`: key;
  `experiment`: view, baseline, challenger, measures, by, columns, where;
  `observation`: id, snapshot) appears in the legend line the agent was shown
  for that key.
- Both scripts made only `arc_ask` calls, all `ok`. `arc_run` was offered but
  not needed, because the task only reads.

To show the test depends on the new lines, run it with the pre-5b meanings.
Checks 1 and 3 go red, and the counter test stays green:

```
$ d=$(mktemp -d); k=$(node --disable-warning=ExperimentalWarning trials/legend/keys.ts before $d)
$ ARC_KEYS_DIR=$k node --disable-warning=ExperimentalWarning --test test/legend.test.ts
not ok 1 - every evaluation key's H3 legend line names an argument and the answer's shape
ok 2 - the fetch counter tells a session that fetched first from one that didn't, from receipts
not ok 3 - a fresh agent holding only home acts from legend lines alone and fetches nothing
```

### 3. Every evaluation key's H3 legend line names an argument and the answer's shape: pass

Test 1 in `test/legend.test.ts` asserts this per key. It renders
`renderWorkingSet(world, ["energyTransfer","workbench","step4Spike"], "H3")`,
which covers all 13 keys. Each line must lead with `{…}` arguments, then `→`
and a shape, and it must name the arguments listed in the test's `LEGEND`
table.

Three keys take no arguments: `evaluation`, `questions` and `spikeGuide`. Their
lines say `{} (no args)` and also name the arguments of the next ask
(`experiment {view:"selection", baseline, challenger, measures}`,
`score {question, answer}`, `recordedAttempts {where, sort, limit}`).

`node --disable-warning=ExperimentalWarning trials/legend/lines.ts`:

**Before**

```
- evaluation (code): Read the goal, frozen inputs, question IDs and scoring rules. Ask evaluationRun for plans, experiment for results.
- questions (code): Read question prompts and answer formats by question ID.
- score (code): Grade a structured answer offline with {question, answer}. Read questions for the format.
- evaluationRun (code): Preview with {}. For configured evals use {view:"schedule",condition?,question?,repeat?} for exact inputs. Read saved runs with {view:"list"} or {id,view:"summary"}.
- experiment (code): Eval Desk · Select, measure and compare records with {view:"selection"}. Use {} for the full experiment. Open one id with observation.
- observation (code): Open one recorded attempt or study finding by {id,snapshot} from experiment. Omit snapshot for a live read. Stale returns no answer. Includes evidence, score or verdict and gaps.
- judgement (code): List assessments for a saved attempt with {id}, or ask a judgement arc for its immutable record.
- rubric (agent): Assess a saved response with a rubric. This agent key can call a provider. Supply question, reference, answer and field names.
- localRun (code): Read the scripted schedule and history, or inspect one run with {id}. Earlier workbench snapshots are read-only.
- scriptScore (code): Compare the scripted answer to the saved arithmetic reference using exact text.
- spikeGuide (markdown): Scope, arms, handle forms and evidence limits for the Arc object spike.
- recordedAttempts (code): Original attempt records with id, line and SHA-256. Args {where,omit,sort,offset,limit}. Try where:{correct:false} or sort:'-wall_ms'. Pages default to 5, maximum 50.
- spikeScore (code): Check a saved Step 4 answer by id with the pinned original scorer. No model call.
```

**After**

```
- evaluation (code): {} (no args) → {id, revision, goal, subject, snapshot:{path:sha256}, questions:[id], scoring}. Then on this arc: questions {} for prompts, experiment {view:"selection", baseline, challenger, measures} for results, evaluationRun {} to run it.
- questions (code): {} (no args) → {<question id>: {prompt, format}}. Grade an answer to one with score {question, answer}.
- score (code): {question, answer} → {question, revision, status: correct|partial|incorrect|abstained|invalid, points, possible, fields:{<name>: correct|incorrect|missing}}. Offline, no model.
- evaluationRun (code): {} → the plan; {view:"schedule", condition?, question?, repeat?} → [input]; {view:"list"} → [{id, question, condition, status, points, inputTokens, …}]; {id, view:"summary"|"attempt"|"grade"} → one attempt; {view:"verify"} → integrity per attempt. Dispatch an input unchanged with arc_run {input}.
- experiment (code): {view:"selection", columns?, baseline?, challenger?, by?, measures?, where?, scope?} → {rows:[{<by fields>, <measures>, comparison?:{<measure>:{baseline, challenger, difference}}, where}], totals:{<measures>, comparison?}, selection, members, nextOffset}. {} → the full grid. Open an id with observation {id, snapshot}.
- observation (code): {id, snapshot?} (an attempt id from experiment) → {arc, snapshot, item:{id, record:{status, answer, expected, fields, input_tokens, …}}, input, counterparts, success, trace:{status, gap}}. A stale snapshot returns no answer.
- judgement (code): {id} (a saved attempt id) → [{id, judge, key, status, points, possible, fields, note, evidence, default}], every assessment of it; {id, view:"target"} → field names and evidence. A judgement.* arc takes {} → its record.
- rubric (agent): {question, reference, answer, fields:[name]} → a job id; arc_wait gives {fields:{<name>: correct|incorrect|missing|justified abstention}, note}. Calls a provider.
- localRun (code): On workbench: {} → {preview:{tasks, conditions, maxCalls, …}, runs:[…]}; {id} → that run {state, completed, attempts:[…]}. A trial.<id> arc takes {}. Start, resume or cancel through arc_run.
- scriptScore (code): {question, answer, id?} → {question, revision, status: correct|incorrect, points, possible:1, fields:{answer}}. Exact text match, no model.
- spikeGuide (markdown): {} (no args) → markdown: scope, arms, handle forms and evidence limits of the Step 4 spike. Its records: recordedAttempts {where, sort, limit} on step4Spike.
- recordedAttempts (code): {where?, omit?, sort?, offset?, limit?} → {status, total, rows:[{id, line, sha256, record}], nextOffset}. E.g. {where:{correct:false}} or {sort:"-wall_ms"}; limit 5, max 50.
- spikeScore (code): {id} (a saved Step 4 attempt) → {status: correct|incorrect, points, possible:1, fields:{answer}, revision, scorer}. Pinned original scorer, no model.
```

### 4. `trials/legend/` holds the real-model measurement, and the rate is stated as unknown: pass

`trials/legend/README.md` has the commands. `trials/legend/tasks.json` has the
8 tasks. `trials/legend/run.ts` is the runner.

```sh
node --disable-warning=ExperimentalWarning trials/legend/run.ts --arm before --repeat 3 --out trials/legend/before.jsonl
node --disable-warning=ExperimentalWarning trials/legend/run.ts --arm after  --repeat 3 --out trials/legend/after.jsonl
```

This is 48 real-model sessions. It has not been run. **The real-model fetch
rate is unknown** for both arms. The plumbing was checked offline with
`--faux`. Each arm printed 8 task lines and
`{"tasks":8,"fetched":0,"answered":0,"rate":0}`, which is the expected result
for sessions that ask nothing.

## 2. Observed

- **Codemode loses `arc_hold`'s legend.** In a codemode session (`openDeskArc`
  with the faux provider) holding `home`, a script ran
  `find {key:"evaluation"}` and then `arc_hold({ids})`. The script received
  only `{"held":5,"added":[…],"unknown":[]}`. The next request's
  `working_set` section was still `home: find` with only `find`'s legend
  line. The legend lines for the held arcs never reached the model. The
  cause is that codemode returns a tool's `structuredOutput` to the script
  when the tool declares an output schema, and `arc_hold`'s schema is
  `{held, added, unknown}` (arc-object `src/harness/extension.ts`). The
  rendered text from `renderWorkingSet` goes only into `output`, which
  codemode drops. The probe was a throwaway test file, deleted afterwards.
  To reproduce it, take test 3's session helper and run the script
  `const ids=(await tools.arc_ask({arc:"home",key:"find",args:{key:"evaluation"}})).value; return JSON.stringify(await tools.arc_hold({ids}))`.
- In that same probe, the second request's `working_set` section text was
  wrapped twice, as `<working_set>\n<working_set>\n…</working_set>\n</working_set>`.
  That is core rendering behaviour and was not investigated.
- `asked` (a graph key, `in during`) lists receipt ids sorted by id, not by
  time. The counter orders them by the receipts table's `seq`.
- Changing the first lines did not change any other test: 54 pass, 1 skipped
  as before.

## 3. Inferred

- The codemode `arc_hold` gap probably explains part of milestone 6's fetching.
  An agent that holds an arc in codemode is never shown its keys' legend, so
  asking for `markdown` is the only way it can learn a key. The new lines
  reach a codemode agent through `find {view:"arc", id}` or `find {query}`,
  or through the working set when the arc is held at the start. They do not
  reach it through a later `arc_hold`.
- The fix is a core change in arc-object, kept free of evaluation terms. Put
  the rendered additions in `arc_hold`'s structured output, for example a
  `shown: string` field. That way a script receives what the non-codemode
  tool result already carries. I did not make it, because arc-object is
  outside this task's ownership. The orchestrator decides.

## 4. Unknown

- The real-model fetch rate, before and after. Not run (no paid runs).
- Whether a real model, holding only `home`, thinks to use
  `find {view:"arc", id}` to read the legend lines, rather than fetching
  `markdown`. Because of the `arc_hold` gap above, a fetch in the real run
  can mean that the legend never reached the model, not that it was
  insufficient.
- Whether the H3 lines got long enough to cost noticeably more tokens. The
  longest after-line is `experiment`'s, at 320 characters, up from about
  135 before.

## 5. Changed

- `keys/*/meaning.md` for all 13 evaluation keys: a new first line of the form
  `{arguments} → answer shape`, plus the next ask where it matters. Where the
  old first line carried detail that the new one lacks, it moved to line 2
  (`evaluation`, `questions`, `score`, `recordedAttempts`, `rubric`,
  `localRun`, `judgement`, `observation`, `experiment`, `evaluationRun`,
  `spikeScore`, `spikeGuide`, and `scriptScore` with one added sentence about
  `id`). The rest of each file is unchanged.
- `test/legend.test.ts` (new): the three tests above.
- `trials/legend/` (new):
  - `fetch-rate.ts`: `askedIn`, `countTask` and `fetchRate`, which count from
    `asked` and receipts.
  - `keys.ts`: the keys folder for the before and after arms.
  - `before/<key>/meaning.md`: the pre-5b meanings, copied verbatim.
  - `lines.ts`: prints the legend lines of each arm.
  - `tasks.json`: the 8-task set.
  - `run.ts`: the real-model runner, plus an offline `--faux` mode.
  - `README.md`: the commands and the gap.
- No primitive was added. The counter is a trial script, not a key: it sits
  outside this task's file ownership for `src/`, `keys/` and `home.json`, and
  it only composes `asked` and `receipt` reads. Nothing was deleted.

## 6. Disputed checks

None.
