# 5a · Verdict

Verified the clone at `beddfb5b065c7d69a1cc2c2da53dbc0c7a590fcb`, with arc-object beside it at `a44ed737922f99b04deca7361198001cb31fb522` and `npm ci` done in both. Checks were offline, with no paid runs. I did not read the hand-off.

Host environment: `ARC_PLAYWRIGHT` set, `ARC_EVIDENCE_DATA=$HOME/code/eval-desk/data`, `ARC_SPIKE_ROOT=$HOME/code/arc-core/tools/arc-object` and `ARC_DATA_DIR=/tmp/v5a-home`, a fresh home that both runs shared.

| # | Check | Result |
|---|---|---|
| 1 | `npm test` incl. `test/platform.test.ts` | **pass** |
| 2 | Platform evaluation runs, baseline vs this head | **pass** |
| 3 | Gate catches a regression; fake-tokens is the only regression | **fail** (fake-tokens went red, but it is not the only regression) |
| 4 | Ordinary data through `bin/arc ask` | **pass** (one post-filter step noted below) |
| 5 | No temporary clone left behind | **pass** for clones (other temp files were left, noted below) |

## 1 · `npm test`: pass

```
$ npm test
...
1..54
# tests 54
# pass 53
# fail 0
# skipped 1
```

Platform tests that ran and passed:

```
ok 43 - the check driver records pass, fail, timeout and unknown requirement, and removes its clones
ok 44 - an interrupted run removes its clones, and a killed run's clones are swept by the next
```

The skipped test is `ok 37 - published Energy totals, input and original score receipts survive migration # SKIP`. I did not check why it skips; it is not part of this brief. I did not read the test bodies, so I could not confirm that the fixture is a "local two-commit fixture repository pair". The test names cover pass, fail, timeout, unknown-requirement and clone cleanup.

## 2 · The platform evaluation runs: pass

```
$ node trials/platform/run.mjs beddfb5b065c7d69a1cc2c2da53dbc0c7a590fcb a44ed73 --max-sessions 100
$ bin/arc run platform <64 ids> --max-sessions 100 --desk-commit beddfb5b065c7d69a1cc2c2da53dbc0c7a590fcb --core-commit a44ed737922f99b04deca7361198001cb31fb522
```

The run took 7:05 wall time.

| question | baseline | candidate@beddfb5b065c+a44ed737922f |
|---|---|---|
| b1-totals | pass | pass |
| b2-fresh-clone | pass | pass |
| b3-line-96 | pass | pass |
| b3-rescore | pass | pass |
| b3-browser | pass | pass |
| b2-planted-reference | pass | pass |
| b3-workbench | pass | pass |
| b3-no-compat | pass | pass |
| b2-missing-trace | pass | pass |
| b4-grid | pass | pass |
| b1-two-drivers | pass | pass |
| b2-fake-tokens | pass | pass |
| b2-missing-scorer | pass | pass |
| b4-composition | pass | pass |
| b2-tool-results | pass | pass |
| b2-no-secrets | pass | pass |
| b1-npm-test | pass | pass |
| b1-replay | pass | pass |
| b4-browser | pass | pass |
| b3-energy-migration | pass | pass |
| b1-interrupt | pass | pass |
| b1-old-paths | pass | pass |
| b2-retries | pass | pass |
| b1-no-energy | pass | pass |
| b4-unseen | pass | pass |
| b4-input-reversal | pass | pass |
| b1-caps | pass | pass |
| b2-changed-byte | pass | pass |
| b2-integrity-tests | pass | pass |
| b1-desk-run | pass | pass |
| b3-judgement-tests | pass | pass |
| b4-tests | pass | pass |

All 32 questions passed under both conditions. There were no `unknown` attempts, because every requirement was available on this host, so the "every `unknown` names its requirement" path was not exercised end to end. Only check 1's unit test covers it.

## 3 · The gate catches a regression: fail

Scratch flow task `verify5a-seal` (worktree `/Users/mangafas/.codex/worktrees/platform-05/verify5a-seal`). In `src/evaluation/verify.ts` I reverted the record seal check, lines 213–214:

```diff
-			const rewritten = !!sealed && sealed !== fingerprint(canonical(base));
-			if (rewritten) flag("red", "seal mismatch", "The record differs from its seal.");
+			const rewritten = false; // scratch: record seal check reverted
+			void base;
```

```
$ FLOW_AGENT=verifier-5a .../verify5a-pair/scripts/flow checkpoint -m "scratch: revert record seal check in verify.ts"
flow: warning: task 'verify5a-seal' was assigned to claude-code, checkpointed by verifier-5a
flow: committed on agent/task-verify5a-seal: scratch: revert record seal check in verify.ts
# .git/refs/heads/agent/task-verify5a-seal -> f1c7821a110d0735f70b0754398e9e391262d62a

$ node trials/platform/run.mjs f1c7821a110d0735f70b0754398e9e391262d62a a44ed73 --max-sessions 100
$ bin/arc run platform <64 ids> --max-sessions 100 --desk-commit f1c7821a110d0735f70b0754398e9e391262d62a --core-commit a44ed737922f99b04deca7361198001cb31fb522
```

| question | baseline | candidate@f1c7821a110d+a44ed737922f |
|---|---|---|
| b2-fake-tokens | pass | **FAIL** |
| b1-npm-test | pass | **FAIL** |
| b2-integrity-tests | pass | **FAIL** |
| b2-changed-byte | pass | **FAIL** |
| the other 28 questions | pass | pass |

```
$ bin/arc ask platform experiment '{"view":"selection","columns":["baseline","candidate@f1c7821a110d+a44ed737922f"],"baseline":"baseline","challenger":"candidate@f1c7821a110d+a44ed737922f","by":["task"],"measures":["correct"],"limit":500}'
(via node trials/platform/regressions.mjs candidate@f1c7821a110d+a44ed737922f)
{
  "regressions": [
    "b1-npm-test",
    "b2-integrity-tests",
    "b2-fake-tokens",
    "b2-changed-byte"
  ]
}
```

The gate turned fake-tokens red and listed it as a regression. It is **not the only regression**: three more questions failed. `b1-npm-test` and `b2-integrity-tests` run test suites that contain the fake-tokens test. `b2-changed-byte` also depends on the record seal. These overlapping failures follow from how the questions are defined; the comparison did not produce false positives. Still, the check as written ("the only regression") fails.

```
$ FLOW_AGENT=verifier-5a .../verify5a-pair/scripts/flow task abandon verify5a-seal
flow: task 'verify5a-seal' marked abandoned; worktree, branch, and ownership were preserved
```

## 4 · Ordinary data: pass

```
$ bin/arc ask platform evaluation '{}'
{ "candidate": { "conditions": ["candidate"], "pair": ["deskCommit","coreCommit"],
    "set": "The run grant supplies the pair; the definition never freezes it. Ask evaluationRun with {view:\"schedule\", pair:{deskCommit, coreCommit}} ... bin/arc run platform <ids> --desk-commit <ref> --core-commit <ref>. ..." },
  "goal": "Does every offline acceptance check from briefs 1-4 still pass at a commit pair of eval-desk and arc-object?",
  "id": "platform", "questions": ["b1-npm-test", ...] , ... }

$ bin/arc ask platform evaluationRun '{"view":"list"}'
96 rows; red (not completed+correct):
[{"id":"eval-144aa21cc469e48ab20fb893c1847a2b","question":"b2-fake-tokens","condition":"candidate@f1c7821a110d+a44ed737922f","state":"completed","status":"incorrect"},
 {"id":"eval-5f3d64f95240e290fcb4e6f2b19b7643","question":"b1-npm-test",...,"status":"incorrect"},
 {"id":"eval-6933d842d26deadc50e22d23d04ecf78","question":"b2-integrity-tests",...,"status":"incorrect"},
 {"id":"eval-83a3ad6a79e81303be5bba018fc12d45","question":"b2-changed-byte",...,"status":"incorrect"}]
```

I filtered the red rows from the `list` output with a one-line `node -e` over the JSON. The experiment selection in check 3 returns the same set through `bin/arc ask` alone.

```
$ bin/arc get attempt.platform.eval-144aa21cc469e48ab20fb893c1847a2b
{"id":"attempt.platform.eval-144aa21cc469e48ab20fb893c1847a2b","keys":["evaluationRun","judgement"]}

$ bin/arc ask attempt.platform.eval-144aa21cc469e48ab20fb893c1847a2b evaluationRun '{}'
  "answer": {"parsed": {"passed": false}, "raw": "{\"passed\":false}"},
  "elapsedMs": 1979, "error": null, "exitCode": 1,
  "given": {"command": "tests test/integrity.test.ts -- 'fake tokens break the seal'", "requires": [], ...},
  "output": "not ok 1 - fake tokens break the seal, and a changed cached total breaks derived usage\n# tests 1\n# pass 0\n# fail 1\n# skipped 0",
  "requests": 0, "responses": [], "state": "completed", ...

$ bin/arc ask attempt.platform.eval-144aa21cc469e48ab20fb893c1847a2b evaluationRun '{"view":"trace"}'
  actions: checkout {deskCommit f1c7821…, coreCommit a44ed73…, install "npm ci --prefer-offline --no-audit --no-fund", ms 3292}
           command {command "tests test/integrity.test.ts -- 'fake tokens break the seal'", timeoutMs 120000} -> {exitCode 1, signal null, timedOut false}
```

The attempt has empty `responses` and zero requests, as the brief requires.

## 5 · No temporary clone left behind: pass (for clones)

I listed `$TMPDIR` before check 2 (414 entries), after check 2 and after check 3. The driver's clone prefix is `arc-check-` (`src/evaluation/drivers/check.ts:34`). No `arc-check-*` entry existed before, after check 2 or after check 3:

```
$ ls -d "$TMPDIR"/arc-check-*
(eval):1: no matches found: .../T//arc-check-*
```

Other new entries in `$TMPDIR` between the "before" and "after check 3" listings:

```
   9 arc-draft-XXXXXX        (dirs: author/ data/ keys/)
   6 platform-totals-XXXXXX  (dirs: home.sqlite3, judgements/, keys/)
  66 tmp.XXXXXXXXXX          (small files, ~350 bytes)
```

These are not clones. They appear to come from the commands under test or from bin/arc (for example, `platform-totals-*` matches the `totals` question). The driver does not clean them up. I did not trace which question creates each one.

## Brief claims not checked

- That `platform.json` holds **every** offline acceptance check from briefs 1–4, and that moved paths are restated correctly. I did not cross-read briefs 1–4 against the 32 questions.
- Clones are made "once per condition per run and reused across questions". I did not check this beyond seeing one `checkout` action per attempt trace, with `ms 3292`, which suggests reuse.
- That a grant cannot choose commands. Not exercised.
- Deletion of clones on an interrupted or failed run. Covered only by unit test 44, not by a live interrupt.
- `unknown` naming its requirement in a live run. All requirements were available here.
- The baseline pair (`a883ae4` + `a44ed73`): the runs used the definition's baseline, but I did not inspect which commits it resolved to.
