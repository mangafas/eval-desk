# 5b · Verdict

The repository was checked at `3372d3499417d05e620cb9e6dd23266d85790497`. The branch is `agent/task-p5b`, and its ref was read from `.git/refs/heads/agent/task-p5b`. The clone was clean. arc-object sat beside it at `a44ed73`, and `npm ci` had been run in both. All checks were offline. No paid runs were made, and the hand-off was not read.

| # | Check | Result |
|---|---|---|
| 1 | `npm test` passes, including `test/legend.test.ts` | **pass** |
| 2 | Fresh-agent check, scripted | **pass** |
| 3 | Legend lines at H3 name an argument and the answer's shape; before and after pasted | **pass** (see note) |
| 4 | `trials/legend/` holds the real-model command and task set; the hand-off states the rate as unknown | **pass** for `trials/legend/`; **unknown** for the hand-off |

## 1 · `npm test`

```
$ npm test
...
ok 43 - every evaluation key's H3 legend line names an argument and the answer's shape
ok 44 - the fetch counter tells a session that fetched first from one that didn't, from receipts
ok 45 - a fresh agent holding only home acts from legend lines alone and fetches nothing
...
1..55
# tests 55
# pass 54
# fail 0
# cancelled 0
# skipped 1
```

The skipped test is not part of 5b: `ok 37 - published Energy totals, input and original score receipts survive migration # SKIP`.

The legend file alone:

```
$ node --disable-warning=ExperimentalWarning --test test/legend.test.ts
ok 1 - every evaluation key's H3 legend line names an argument and the answer's shape
ok 2 - the fetch counter tells a session that fetched first from one that didn't, from receipts
ok 3 - a fresh agent holding only home acts from legend lines alone and fetches nothing
# tests 3
# pass 3
# fail 0
# skipped 0
```

## 2 · Fresh-agent check, scripted

This is test 3 in `test/legend.test.ts`, and it passed in both runs above. I read the test to confirm it asserts what the brief asks:

- **A codemode agent on the faux provider that holds only `home`.** `openDeskArc({..., hold: ["home"]})` is called with `fauxModels()`, and the test asserts that the working set is `^home: find$`.
- **The task.** The first script finds the evaluations through `find` and reads each key's legend line. The second script, written from those lines, picks the evaluation with the largest input difference at equal score. The test asserts `energyTransfer`, `broad` vs `selective`, task `volatility` and difference `-63426`. It then opens the worst case through `observation` and asserts `transfer-1-volatility-broad-2`, `correct` and input `34016`. It returns the selection, and the test asserts that this selection reopens through `experiment` to rows that include the worst case.
- **Only `find`, the evaluation keys and `arc_run`.** Reading the receipts with `countTask`, the test asserts that the set of keys asked is exactly `["experiment", "find", "observation"]` and that every ask was `ok`. It also asserts that every nested tool call was `arc_ask` with status `ok`, and that `arc_run` was offered in the codemode section but never used.
- **No `source` or `markdown`, checked from receipts.** The test asserts `[count.answered, count.fetched, count.fetches] === [true, false, []]`. That count comes from `asked` on the conversation arc (`trials/legend/fetch-rate.ts`, `askedIn`), not from the transcript.

## 3 · Legend lines at H3: before and after

```
$ node --disable-warning=ExperimentalWarning trials/legend/lines.ts
```

**Before** (the arm in `trials/legend/before/`):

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

**After** (`keys/` as committed):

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

All 13 keys the brief names are present. Each "after" line gives its arguments and then, after `→`, the shape of the answer. Test 1 in `test/legend.test.ts` asserts this per key. It also checks that these are the lines `renderWorkingSet(..., "H3")` produces, by comparing each one with `legendLine`.

**Note.** `evaluation`, `questions` and `spikeGuide` take no arguments of their own. `keys/evaluation/source.py` is `def evaluation(arc)` and `keys/questions/source.py` is `def questions(arc)`. `spikeGuide` is a markdown key. Their lines say `{} (no args)`, and the arguments they name belong to the key to ask next (`experiment {view, baseline, …}`, `score {question, answer}`, `recordedAttempts {where, sort, limit}`). I count this as meeting "names at least one argument", because a key with no arguments cannot name one of its own. The orchestrator may read the check more strictly.

## 4 · Real-model measurement in `trials/legend/`

The folder holds:

- `README.md`, with the exact command: `node … trials/legend/run.ts --arm before|after --repeat 3 --out …`. It is marked "not run", and the README says "Before the run, the rate is **unknown**".
- `tasks.json`, with 8 read-only tasks.
- `run.ts`, `fetch-rate.ts`, `keys.ts`, `lines.ts`, and the `before/` meanings.

To check that the command runs, without the real model, I used the `--faux` switch the README documents:

```
$ node --disable-warning=ExperimentalWarning trials/legend/run.ts --arm after --faux
...
{"arm":"after","repeat":1,"task":"workbench","status":"done",...,"fetched":false,"answered":false,"fetches":[],"answer":null,"asked":[],"expectMet":"0/2","final":"done","seconds":0.002}
{"arm":"after","model":"faux","tasks":8,"fetched":0,"answered":0,"rate":0}
```

That output matches the README's claim for `--faux`: rate 0 over 8 unanswered tasks. I did not run the command without `--faux`, because that would be a paid run.

**Unknown:** the half of the check that says "the hand-off states the fetch rate as unknown". I was told not to read any `05*-handoff.md`.

## Claims I could not check

- **The outcome itself.** I don't know whether a real agent acts from legend lines alone, or what the before and after fetch rates are. Neither was run, by design.
- **Whether `trials/legend/before/` holds the meanings as they were before 5b.** Git commands were not available in this session, so I could not compare it with `e5fcb8f`.
- **Whether arc-object was left untouched by 5b**, as the brief requires for core keys. This also needed git history.
- **The README's "Known gap: arc_hold in codemode".** It says a script gets only `{held, added, unknown}` from `arc_hold`, and that the `working_set` section is not refreshed. I did not test this.
- **The fetch-rate definition, one small difference.** The brief defines the rate as fetching "before its first ask that answered the task". `fetch-rate.ts` also counts an unanswered task as fetched if it fetched at any point. The README describes the rate only in the brief's terms, but `fetch-rate.ts` documents the extra rule in its header comment ("it counts as fetched when it fetched at all"). The offline test covers this case (`fetchRate([a, b, c])` gives `1/3`). I did not test whether it changes real-model results.
