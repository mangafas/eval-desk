# 5a · hand-off

Task `p5a`. Candidate tested in check 2: eval-desk `8968b6a000140fd2e1ae9dae6d95696b8b6fbfd8` with arc-object `a44ed737922f99b04deca7361198001cb31fb522`. The hand-off commit adds this file only. All runs used one home, `ARC_DATA_DIR=/tmp/p5a-evidence/home`. The host made every requirement available:

```sh
export ARC_DATA_DIR=/tmp/p5a-evidence/home
export ARC_SPIKE_ROOT=$HOME/code/arc-core/tools/arc-object
export ARC_PLAYWRIGHT=$HOME/code/arc-projects/desk-kit/node_modules/playwright/index.mjs
export ARC_EVIDENCE_DATA=$HOME/code/eval-desk/data
```

## Checks

1. **Pass.** `node_modules/.bin/tsc --noEmit` exited 0. `npm test` reported `tests 54, pass 53, fail 0, skipped 1`. The skipped test is brief 3's `published Energy totals…`, which skips without `data/energy-evaluator`, as before this brief. `test/platform.test.ts` has 2 tests, both passing:
   - `the check driver records pass, fail, timeout and unknown requirement, and removes its clones`. It runs `runOffline` on two local fixture repositories with two commits each (`core`, `desk`), with `npm ci --offline` in both and no network. It covers:
     - pass (exit 0, graded `correct`) and fail (exit 1, `incorrect`)
     - timeout: `failed`, `Timed out after 500 ms`, exit code `null`, output kept
     - unknown requirement: `unknown`, `Requires browser (a Playwright module)…`, no clone and no command
     - side-by-side clones at the right commits, one clone per pair reused across questions
     - zero usage, not unknown, and verify `ok`
     - regressions composed from `experiment`: exactly `["state"]`
     - a failed checkout (`deadbeef`) failing each attempt with the reason
     - the temp folder empty after every run
   - `an interrupted run removes its clones, and a killed run's clones are swept by the next`. SIGTERM removes the clones. SIGKILL leaves them, and the next `checkRun` removes clones whose pid is gone.

2. **Fail as written.** At candidate `8968b6a`, 31 of 32 questions pass under both conditions. `b4-browser` (brief 4 checks 4, 6, 7 and 8, `trials/browser/analysis.mjs`) passed under baseline and failed at repeat 1 of the candidate. There are no `unknown` results, because every requirement was available.

   ```sh
   node trials/platform/run.mjs 8968b6a000140fd2e1ae9dae6d95696b8b6fbfd8 a44ed73 --max-sessions 100
   # $ bin/arc run platform <64 ids> --max-sessions 100 --desk-commit 8968b6a000140fd2e1ae9dae6d95696b8b6fbfd8 --core-commit a44ed737922f99b04deca7361198001cb31fb522
   ```

| question | baseline | candidate@8968b6a00014+a44ed737922f |
|---|---|---|
| b4-composition | pass | pass |
| b3-line-96 | pass | pass |
| b3-browser | pass | pass |
| b3-judgement-tests | pass | pass |
| b4-tests | pass | pass |
| b1-npm-test | pass | pass |
| b1-interrupt | pass | pass |
| b2-missing-trace | pass | pass |
| b4-grid | pass | pass |
| b3-workbench | pass | pass |
| b2-planted-reference | pass | pass |
| b1-two-drivers | pass | pass |
| b2-fresh-clone | pass | pass |
| b2-fake-tokens | pass | pass |
| b2-missing-scorer | pass | pass |
| b1-no-energy | pass | pass |
| b1-desk-run | pass | pass |
| b3-rescore | pass | pass |
| b2-no-secrets | pass | pass |
| b1-old-paths | pass | pass |
| b1-replay | pass | pass |
| b2-integrity-tests | pass | pass |
| b4-unseen | pass | pass |
| b4-browser | pass | FAIL |
| b2-retries | pass | pass |
| b4-input-reversal | pass | pass |
| b1-caps | pass | pass |
| b2-changed-byte | pass | pass |
| b3-no-compat | pass | pass |
| b3-energy-migration | pass | pass |
| b1-totals | pass | pass |
| b2-tool-results | pass | pass |

   The failure's output (`evaluationRun {id:"eval-9c728e1ee29fcf9d8384d2a0fa4a6d79", view:"attempt"}`) is a scripted codemode step that returned `Script error:` instead of JSON:

   ```text
   P/H2 0/15, C/H2 15/15, opened 15. Input and challenger change kept 5 tasks.
   adapt-1|P|H2|1 same 15 IDs in browser, reload and experiment
   SyntaxError: Unexpected token 'S', "Script err"... is not valid JSON
       at …/arc-check-73287-wRV91g/1/eval-desk/trials/browser/analysis.mjs:97:38
   ```

   The same question passed at candidates `52a6170` and `9c51fd6`, and in a granted repeat at `8968b6a`. See Observed and Disputed checks.

   **How a caller sets the candidate pair.** `bin/arc ask platform evaluation` reports `candidate: {conditions:["candidate"], pair:["deskCommit","coreCommit"], set:"…"}`. `evaluationRun` gives the same text in `command`. A grant supplies the pair, either with `{view:"schedule", pair:{deskCommit, coreCommit}}` (full hex commits) or with `bin/arc run platform <ids> --desk-commit <ref> --core-commit <ref>`. The CLI resolves each ref in this eval-desk and the arc-object beside it. The pair's slots are named `candidate@<desk12>+<core12>`, so every candidate is its own column against `baseline`.

3. **Fail as written.** The scratch task `scratch5a-seal`, in a separate clone pair as the orchestrator directed, set `rewritten = false` in `src/evaluation/verify.ts`. That reverts brief 2's record-seal comparison, and it was the only change in scratch commit `9c51fd6b9227fbf2f15ff0f60c1c97fb46b2c9a3`. The run was made from `…/desk-platform.L0JKstCGjH/scratch5a-pair/eval-desk`. `b2-fake-tokens` went red, but it was not the only regression. All five are listed below and under Disputed checks. The scratch task was then abandoned with the clone's `scripts/flow task abandon scratch5a-seal`, which reported `marked abandoned; worktree, branch, and ownership were preserved`.

   ```sh
   node trials/platform/regressions.mjs candidate@9c51fd6b9227+a44ed737922f
   # $ bin/arc ask platform experiment '{"view":"selection","columns":["baseline","candidate@9c51fd6b9227+a44ed737922f"],"baseline":"baseline","challenger":"candidate@9c51fd6b9227+a44ed737922f","by":["task"],"measures":["correct"],"limit":500}'
   {"regressions": ["b1-npm-test", "b1-desk-run", "b2-integrity-tests", "b2-fake-tokens", "b2-changed-byte"]}
   ```

4. **Pass.** All of these used `bin/arc ask`:

   ```text
   $ bin/arc ask home find '{"key":"evaluation"}'
   [
     "energyRisk",
     "energyTransfer",
     "energyTransfer2",
     "platform",
     "warehouse"
   ]
   
   $ bin/arc ask platform experiment '{"view":"selection","scope":"failed","unit":"task","by":["task"],"measures":["scheduled","failed"],"limit":500}'
   {"unit": "task", "predicate": {"columns": ["baseline", "candidate@52a6170be2a9+a44ed737922f", "candidate@9c51fd6b9227+a44ed737922f", "candidate@8968b6a00014+a44ed737922f"], "conditions": ["baseline", "candidate@52a6170be2a9+a44ed737922f", "candidate@9c51fd6b9227+a44ed737922f", "candidate@8968b6a00014+a44ed737922f"], "count": "scheduled", "query": "", "scope": "failed", "tasks": null, "where": {}}, "rows": [{"task": "b1-npm-test", "scheduled": 4, "failed": 1, "where": {"task": "b1-npm-test"}}, {"task": "b1-desk-run", "scheduled": 4, "failed": 2, "where": {"task": "b1-desk-run"}}, {"task": "b2-integrity-tests", "scheduled": 4, "failed": 1, "where": {"task": "b2-integrity-tests"}}, {"task": "b2-fake-tokens", "scheduled": 4, "failed": 1, "where": {"task": "b2-fake-tokens"}}, {"task": "b2-changed-byte", "scheduled": 4, "failed": 1, "where": {"task": "b2-changed-byte"}}, {"task": "b4-browser", "scheduled": 5, "failed": 1, "where": {"task": "b4-browser"}}], "members": {"baseline": null, "by": ["task", "condition", "repeat", "status", "id"], "challenger": null, "columns": ["baseline", "candidate@52a6170be2a9+a44ed737922f", "candidate@9c51fd6b9227+a44ed737922f", "candidate@8968b6a00014+a44ed737922f"], "contaminated": "exclude", "grid": false, "judge": "default", "limit": 500, "measures": ["scheduled", "failed"], "offset": 0, "query": "", "scope": "failed", "snapshot": "4aa154929296eee3fea293c86b19f5b98eb022a7775c55f83fc4c84c1a983280", "unit": "task", "view": "selection"}}
   $ bin/arc ask platform experiment '{"baseline":null,"by":["task","condition","repeat","status","id"],"challenger":null,"columns":["baseline","candidate@52a6170be2a9+a44ed737922f","candidate@9c51fd6b9227+a44ed737922f","candidate@8968b6a00014+a44ed737922f"],"contaminated":"exclude","grid":false,"judge":"default","limit":500,"measures":["scheduled","failed"],"offset":0,"query":"","scope":"failed","snapshot":"4aa154929296eee3fea293c86b19f5b98eb022a7775c55f83fc4c84c1a983280","unit":"task","view":"selection","where":{"task":"b2-fake-tokens"},"count":"failed"}'
   [{"id": "eval-cff81c6d478238218e2e1d907c44ea1e", "task": "b2-fake-tokens", "condition": "candidate@9c51fd6b9227+a44ed737922f", "repeat": 1, "status": "incorrect"}]
   ```

   Then the attempt (prompt and command lines omitted here):

   ```text
   $ bin/arc ask platform evaluationRun '{"id":"eval-cff81c6d478238218e2e1d907c44ea1e","view":"attempt"}'
   {
    "slot": {
     "condition": "candidate@9c51fd6b9227+a44ed737922f",
     "question": "b2-fake-tokens",
     "repeat": 1
    },
    "subject": {
     "config": {
      "coreCommit": "a44ed737922f99b04deca7361198001cb31fb522",
      "deskCommit": "9c51fd6b9227fbf2f15ff0f60c1c97fb46b2c9a3",
      "requires": [],
      "timeoutMs": 120000
     },
     "driver": "check",
     "sources": {
      "core": "a44ed737922f99b04deca7361198001cb31fb522",
      "desk": "9c51fd6b9227fbf2f15ff0f60c1c97fb46b2c9a3",
      "prelude": "67441e9fcada44d13a1d6cdb1a71604b3aa294f57327e88d267c6e5ca2b04849"
     }
    },
    "given": {
     "opening": [],
     "requires": []
    },
    "answer": {
     "parsed": {
      "passed": false
     },
     "raw": "{\"passed\":false}"
    },
    "responses": [],
    "requests": 0,
    "state": "completed",
    "error": null,
    "exitCode": 1,
    "elapsedMs": 2006
   }
   --- output ---
   not ok 1 - fake tokens break the seal, and a changed cached total breaks derived usage
   # tests 1
   # pass 0
   # fail 1
   # skipped 0
   ```

5. **Pass.** Before and after every run, `ls "$TMPDIR" | grep arc-check` printed nothing and `grep -c` printed `0`. That covers before check 2 (first run), after it, before and after check 3, before and after the check 2 re-run, after the granted repeat, and after the final verify. `$TMPDIR` is `/var/folders/nw/fqm0hfdd1055t_0s9pkb2dpr0000gn/T/`, and the driver creates its run folders there as `arc-check-<pid>-*`. The only clone left on disk is the orchestrator's `scratch5a-pair`, which the orchestrator created.

## Observed

- **The gate caught a real regression introduced by this task.** The first check 2 run, at `52a6170`, showed one regression, `b1-desk-run` (`trials/browser/subjects.mjs`). The cause was `strict mode violation: locator('.task-list summary').filter({ hasText: 'Runs' }) resolved to 2 elements`. Adding `platform.json` put a second experiment with a Runs list into the catalog. The orchestrator granted the file, and the script now acts inside `.task-list[data-key="runs:warehouse"]` with the other evaluations still listed. At `8968b6a` it passes. That run's table:

| question | baseline | candidate@52a6170be2a9+a44ed737922f |
|---|---|---|
| b3-browser | pass | pass |
| b3-line-96 | pass | pass |
| b2-retries | pass | pass |
| b2-missing-trace | pass | pass |
| b4-grid | pass | pass |
| b3-judgement-tests | pass | pass |
| b3-workbench | pass | pass |
| b2-missing-scorer | pass | pass |
| b1-totals | pass | pass |
| b1-two-drivers | pass | pass |
| b2-fresh-clone | pass | pass |
| b1-old-paths | pass | pass |
| b4-unseen | pass | pass |
| b3-rescore | pass | pass |
| b2-fake-tokens | pass | pass |
| b4-composition | pass | pass |
| b1-no-energy | pass | pass |
| b1-caps | pass | pass |
| b1-replay | pass | pass |
| b4-input-reversal | pass | pass |
| b2-no-secrets | pass | pass |
| b1-interrupt | pass | pass |
| b1-npm-test | pass | pass |
| b2-planted-reference | pass | pass |
| b2-changed-byte | pass | pass |
| b1-desk-run | pass | FAIL |
| b3-no-compat | pass | pass |
| b2-integrity-tests | pass | pass |
| b4-browser | pass | pass |
| b2-tool-results | pass | pass |
| b3-energy-migration | pass | pass |
| b4-tests | pass | pass |

- **`b4-browser` at `8968b6a` repeat 1** failed in the scripted codemode step, as shown above. Running `node trials/browser/analysis.mjs` directly at the same head passed 3 of 3 times. A granted repeat through the platform, `{"arc":"platform","id":"eval-43b6c521ff7e37e4ac1c15d0ce012fc5","action":"evaluate","grant":{"maxSessions":1},"again":"eval-9c728e1ee29fcf9d8384d2a0fa4a6d79"}` passed to `bin/arc run`, returned `completed correct`. Because the candidate now has two repeats on that task and baseline has one, `experiment` reports `unequal exposure` for it rather than a difference.
- `evaluationRun {view:"verify"}` over all 129 platform attempts: `{ok: 129, red: 0, unknown: 0, contaminated: 0}`. A check attempt has `responses: []` and `requests: 0`. It derives zero input, output and cost, and verify reports `usageKnown: true`.
- A full run of 64 slots took about 15 minutes, most of it in `npm test`, `test/judgement.test.ts` and the browser checks. A rerun replays saved slots, so baseline ran once for all three candidates.

## Inferred

- `b4-browser` repeat 1 at `8968b6a` was most likely flaky, not a regression. Its diff from `52a6170` touches `trials/browser/subjects.mjs`, `keys/evaluation/source.py` (a field reported only for `platform`) and `trials/platform/run.mjs`, and none of them is on `analysis.mjs`'s path to `studyRetest`. The failing step is a faux-scripted codemode call.
- The four extra regressions in check 3 are the direct effect of the revert. Both `b2-changed-byte` and `b2-integrity-tests` run brief 2's seal assertions, and `b1-npm-test` runs every test. `b1-desk-run` in check 3 is the pre-existing locator failure of `52a6170`, which the scratch commit was based on.

## Unknown

- Why codemode returned `Script error:` once. I could not reproduce it.
- Whether `npm ci --prefer-offline` works on a machine with no npm cache and no network. Every run here had a warm cache.
- The browser, spike and Energy requirements were always available here, so the platform's `unknown` path for them was exercised only by the fixture test, not on `platform` itself.

## Changed

- **Added** `src/evaluation/drivers/check.ts`, the `check` driver and the one primitive in brief 5's budget. It runs one command from the reviewed definition (after an optional reviewed `check.prelude`) in a clone of both repositories side by side at a condition's pair. It clones and runs `check.install` once per pair per run, reuses the clones across questions, and deletes them when the run closes, on SIGINT, SIGTERM or SIGHUP, or on a later run's sweep after SIGKILL. Each command runs in its own process group, which is killed on timeout. The attempt records `exitCode`, the last 50 lines in `output`, and `elapsedMs`, with `answer.parsed = {passed}`, `responses: []`, `requests: 0`, and a trace of the checkout and command actions. A requirement that the host grant doesn't make available gives `unknown`, naming the requirement. Commands get the host environment without `ARC_*`, `npm_*`, `NODE_OPTIONS` or `NODE_TEST_CONTEXT`. Each requirement's variable is set to the granted location or to a path that doesn't exist, so tests can't silently fall back to a default location.
- **Added** `universes/evaluations/platform.json` with 32 questions covering every offline check from briefs 1–4. It defines requirements `browser`, `spike` and `energyData`, scoring on `{passed: true}`, condition `baseline` (`a883ae4` + `a44ed73`) and the open condition `candidate`. Restated paths: core imports in the published-totals script come from `arc-object/src/core/…`, `src/runs` is checked as absent, and `rg` is replaced with `grep`. `tests FILE -- PATTERN` passes only when at least one test ran, none failed and none was skipped, so a renamed test or a missing requirement cannot pass vacuously.
- **Added** `test/platform.test.ts`, plus `trials/platform/run.mjs` (baseline plus one pair, with the per-question table) and `trials/platform/regressions.mjs` (regressions through `experiment`).
- **Changed** these files:
  - `src/evaluation/command.ts`: dispatches check slots to the driver, and the schedule takes the grant's pair.
  - `src/evaluation/offline.ts`: one check run per `runOffline`, closed in `finally`. The default host is this desk and its arc-object, with requirements taken from the host environment. Adds `--desk-commit` and `--core-commit`.
  - `src/evaluation/attempt.ts`: adds `CheckSubject`, `CheckAttempt`, and the `command`, `requires`, `exitCode` and `output` fields.
  - `src/evaluation/save.ts`: `derive` gives zero, not unknown, when an attempt explicitly records `requests: 0` and has no responses.
  - `src/evaluation/verify.ts`: when zero requests were observed, there was no opening context, so verify no longer flags `opening unavailable`.
  - `keys/evaluationRun/source.py`: adds the `check` driver fields, open conditions instantiated by `pair` in `view=schedule`, saved instances listed by `extended`, zero usage in `summary` for zero requests, and `open`, `requirements` and the candidate instructions in the default view.
  - `keys/evaluation/source.py`: adds the `candidate` report.
  - `keys/score/source.py`: booleans now match exactly. Previously `true` never matched.
  - `test/evaluation.test.ts`: `platform` added to the catalog list.
  - `trials/browser/subjects.mjs`: scoped to Warehouse.
- **Regressions** compose from `experiment` (`baseline`/`challenger`, `by:["task"]`, `measures:["correct"]`, rows with a negative difference). No new key or field was added.
- **Not changed:** `keys/score/meaning.md` belongs to p5b and doesn't mention that booleans match exactly.

## Disputed checks

- **Check 3.** All results for scratch pair `9c51fd6` + `a44ed73`, from `/tmp/p5a-evidence/check3.txt`. Because the run granted 96 IDs, the earlier candidate's saved slots were replayed too. `run.mjs` now grants only baseline and the named pair.

| question | baseline | candidate@9c51fd6b9227+a44ed737922f |
|---|---|---|
| b2-fresh-clone | pass | pass |
| b3-line-96 | pass | pass |
| b3-browser | pass | pass |
| b4-composition | pass | pass |
| b2-missing-trace | pass | pass |
| b4-grid | pass | pass |
| b3-workbench | pass | pass |
| b4-browser | pass | pass |
| b1-two-drivers | pass | pass |
| b1-replay | pass | pass |
| b3-rescore | pass | pass |
| b1-npm-test | pass | FAIL |
| b2-fake-tokens | pass | FAIL |
| b2-missing-scorer | pass | pass |
| b1-totals | pass | pass |
| b2-planted-reference | pass | pass |
| b1-no-energy | pass | pass |
| b2-integrity-tests | pass | FAIL |
| b4-tests | pass | pass |
| b3-judgement-tests | pass | pass |
| b2-tool-results | pass | pass |
| b4-unseen | pass | pass |
| b2-no-secrets | pass | pass |
| b1-interrupt | pass | pass |
| b4-input-reversal | pass | pass |
| b2-retries | pass | pass |
| b1-old-paths | pass | pass |
| b3-no-compat | pass | pass |
| b1-caps | pass | pass |
| b1-desk-run | pass | FAIL |
| b3-energy-migration | pass | pass |
| b2-changed-byte | pass | FAIL |

  Regressions: `b2-fake-tokens`, which the check expects, and `b2-changed-byte`, `b2-integrity-tests` and `b1-npm-test`. Those three necessarily fail when the seal comparison is gone, because they assert it. `b1-desk-run` was this task's own locator regression at the base commit `52a6170`, since fixed. With the check as written, "the only regression" cannot hold: any revert that turns `b2-fake-tokens` red also turns red the whole-file and whole-suite questions that contain it. The checks were left as they are. The verifier will repeat this from the fixed head, and at `8968b6a` I'd expect four regressions (the first four above).
- **Check 2.** `b4-browser` failed once at `8968b6a`, passed in a granted repeat on the platform, and passed 3 of 3 times when run directly. The evidence is above. I'm leaving it red as run.
