# 5c · Verdict

Repository: eval-desk at `b62aec8f285c26e3af952463743bc36c234ea37c` (clean temporary clone), arc-object beside it at `8c470b69fa53107e08fd3393f19b06f86dcd080b`, `npm ci` in both. Offline only: faux/scripted providers and the local `check` driver. No paid runs. I did not read the hand-off. Screenshots are in `/var/folders/nw/fqm0hfdd1055t_0s9pkb2dpr0000gn/T//desk-platform.L0JKstCGjH/verify5c-final-screens/<trial>/`.

| # | Check | Result |
|---|---|---|
| 1 | `npm test` passes | **pass** |
| 2 | Journey runs in a browser | **pass** |
| 3 | Existing browser trials still pass | **pass** (all five passed on the first run) |
| 4 | `docs/` contents and link checker | **pass**, but one part is **unknown**: whether those links were already broken before the split |

## 1. `npm test`

```
$ npm test 2>&1 | tail
1..57
# tests 57
# pass 57
# fail 0
# cancelled 0
# skipped 0
# duration_ms 51895.914709
```

## 2. Journey

`ARC_PLAYWRIGHT` was already set in the environment, as `docs/archive/operate.md` describes.

```
$ node trials/browser/journey.mjs $S/journey      # exit 0
setup · platform 6 slots at baseline and candidate@5b6fd135f341+a44ed737922f
1 · definition · platform · driver check · conditions baseline, candidate · 32 questions · revision 9f15cdce9acd
2 · run · POST /api/run {"action":"evaluate","arc":"warehouse","id":"eval-370674fc09a1de14ef4851b9cd41503d","grant":{"maxSessions":1}} → eval-370674fc09a1de14ef4851b9cd41503d · state completed
3 · usage · stock · guide · repeat 1 · completed · Session limit 1 · 1183 input tokens · $0 · usage table input 1183
4 · attempt · eval-370674fc09a1de14ef4851b9cd41503d · abstained · integrity ok
5 · judgement · POST /api/run review → judgement.warehouse.94037863b21cc913e0575f86691b1ad4 · 2/2
6 · regressions · baseline → candidate@5b6fd135f341+a44ed737922f · difference missing slots · regressions []
7 · members · candidate@5b6fd135f341+a44ed737922f · b1-old-paths correct, b2-no-secrets correct, b4-grid correct · opened eval-0fdaad303a3b119bbc4faa24f47852b3 exit 0
journey · 6 steps · screenshots in .../verify5c-final-screens/journey
```

There are seven screenshots (`1-definition.png` … `7-members.png`) because step 6 is split into "regressions" and "members". The script asserts a receipt or run record at each step: it checks that each step's `/api/ask` receipt has status `ok` and the right key, and it compares the `/api/run` answers with what `bin/arc ask` returns.

Notes:
- The platform comparison uses 3 of the 32 questions, so the difference shows as `missing slots` and the regression list is **empty**. Screenshot 6 shows the dialog: "No regressions. No task matched less often under the challenger." The script checks that the desk's regression list matches the agent's `experiment` ask, but this run never shows a non-empty regressions list.
- The script's own comment says this is "a fresh desk home" (a new `ARC_DATA_DIR` temp dir, synced from `home.json` with only the `evaluations` population).

## 3. Existing browser trials

`ARC_SCREENSHOTS=$S/<trial> node trials/browser/<trial>.mjs`; each exited 0 on the first run. `check.mjs` did not time out, so I did not rerun it.

```
=== subjects   EXIT=0
Warehouse access · 0 runs → stock · guide · repeat 1 · completed · Session limit 1 · 1183 input tokens · $0
=== judgements EXIT=0
Codemode and desk judgement.warehouse.87530544471b1c8da97dcad082b6dbe0 eval-370674fc09a1de14ef4851b9cd41503d → new attempt eval-9263b5d1bb350c2b33396ebfeac61d0d
spike-96-3daaeae35c01b8df judgement.step4Spike.4a52131d542b26c40ca942ef4d024f37 56/72 → 57/72 · 1 disagreement · Run again disabled
=== analysis   EXIT=0
P/H2 0/15, C/H2 15/15, opened 15. Input and challenger change kept 5 tasks.
adapt-1|P|H2|1 same 15 IDs in browser, reload and experiment
Substitution labelled. Agent → URL [ 'C2-human' ] → stale → explicit refresh.
=== gap        EXIT=0
  "id": "spike-91-153a583cab563a3e",
  "gap": "Cannot verify the complete results/storage-step4 archive. Only the run log and task definition are confirmed.",
  "answer": "35555", ...
=== check      EXIT=0
  id: 'spike-91-153a583cab563a3e', ui: 'receipt.8caf71eeb38e496ebf742dec', cli: 'receipt.03acc7e9cb994a419d65097e',
  output: 'sha256:0bffff67…', screenshots: '.../verify5c-final-screens/check'
```

(The node SQLite ExperimentalWarning lines are left out above.)

## 4. Docs and links

```
$ ls -A docs
FLOW-TASKS.md  README.md  archive  attempt.md  briefs  configure.md
```

`docs/` holds exactly the listed files plus `archive/`.

Link checker: a small Node script that walks every `.md` under `docs/`, plus `AGENTS.md` and `GLOSSARY.md`. It drops fenced code blocks, skips URLs with a scheme and `#` anchors, then resolves each relative `](…)` target against the file's own directory.

```
BROKEN docs/archive/HANDOFF.md -> ../../../src/runs/worker.py
BROKEN docs/archive/research/02-grading.md -> ../../../../src/runs/worker.py#L105
BROKEN docs/archive/research/04-architecture.md -> ../../../../src/runs/read.py
BROKEN docs/archive/research/05-execution.md -> ../../../../src/runs/worker.py
BROKEN docs/archive/research/05-execution.md -> ../../../../src/runs/read.py
BROKEN docs/archive/research/05-execution.md -> ../../../../src/runs/provider.py
BROKEN docs/archive/research/composition.md -> ../../../../src/runs/read.py
BROKEN docs/archive/research/composition.md -> ../../../../src/runs/command.ts
checked 64 files
```

All 8 broken links point into `src/runs/`, which does not exist in this checkout. No other relative link is broken.

## Not checked

- **"already broken before the split"**: I could not check this. To check it I would have had to read the tree at `a2fbb0e^`, and my `git ls-tree` command was denied in this environment. What I can say: the targets climb above `docs/` to a `src/runs/` that does not exist at this commit.
- The brief says each journey step goes "through the backend call an agent would use". I checked this only as far as `journey.mjs` asserts it, by matching `/api/ask` receipts and `/api/run` records. I did not audit `src/ui` for other routes.
- Brief item 1, "Start with an inventory": I could not check this without the hand-off.
- Brief item 2, "Move everything else to `docs/archive/`, unchanged": I did not check that the moved files are byte-identical (that needs git history). `GLOSSARY.md` and the `AGENTS.md` layout section "match the code": I did not audit this beyond the link check.
- "Definitions stay as files. The desk shows them and doesn't edit them": I did not check this separately.
- "`check.mjs` has failed once on a timeout": I could not reproduce it. It passed on the first run.
