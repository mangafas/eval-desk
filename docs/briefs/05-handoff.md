# 5 · Platform hand-off

## Checks

### 1 and 2 · Integration, tests and independent verdicts

**Pass.** Both suites passed and all three verdicts are present. The only accepted failure is 5a check 3.

Claude Opus 5.5 implemented each worker brief and verified each in separate sessions. The 5a and 5b verifier clones used arc-object `a44ed73`. The last 5c verification and the final platform candidate used arc-object `8c470b69fa53107e08fd3393f19b06f86dcd080b`, the current main at integration. The changes in core since the split were documentation only. Brief 5 made no change in arc-object.

| Task | Worker head | Integrated on main | Verdict | Decision |
|---|---|---|---|---|
| 5b | `3372d3499417d05e620cb9e6dd23266d85790497` | `e49019c` | [5b](05b-verdict.md) | No failures. I checked the hand-off separately because the verifier could not read it. |
| 5a | `beddfb5b065c7d69a1cc2c2da53dbc0c7a590fcb` | `5b6fd13` | [5a](05a-verdict.md) | Accepted check 3 under Disputed checks. |
| 5c | `b62aec8f285c26e3af952463743bc36c234ea37c` | `62f09ab` | [5c](05c-verdict.md) | All four checks passed. I confirmed the eight archived links predate the split. |

After 5b, `npm test` on main reported 55 passes and no skips. Its clean verification clone reported 54 passes and one skip for the local Energy home. After 5a, main reported 57 passes with no skips. The 5a verifier passed all 32 questions under both conditions before testing the deliberate seal change.

The 5c integration passed `npm test` on main (57 passed, 0 skipped). In clean side-by-side clones of the integrated commits, with `npm ci --offline --no-fund --no-audit` in each, I ran the following from eval-desk. The host supplied Chromium, the historical spike and the Energy records.

```sh
export ARC_PLAYWRIGHT="$HOME/code/arc-projects/desk-kit/node_modules/playwright/index.mjs"
export ARC_SPIKE_ROOT="$HOME/code/arc-core/tools/arc-object"
export ARC_EVIDENCE_DATA="$HOME/code/eval-desk/data"
(cd ../arc-object && npm test)                  # 41 passed, 0 failed, 0 skipped
npm test                                       # 57 passed, 0 failed, 0 skipped
(cd ../arc-object && node_modules/.bin/tsc --noEmit)
node_modules/.bin/tsc --noEmit                  # both exited 0
```

### 3 · Platform evaluation

Baseline is the first split pair, eval-desk `a883ae4` and arc-object `a44ed73`. The candidate is the integrated code before adding this report and the three verdicts. I used a fresh local home for the run. To reproduce it, select a new empty folder for `ARC_DATA_DIR`.

```sh
export ARC_DATA_DIR="$HOME/code/eval-desk/data/platform-05/home"
desk=62f09ab2c3deed41d06d4a53712024a9d828c00e
core=8c470b69fa53107e08fd3393f19b06f86dcd080b
node trials/platform/run.mjs "$desk" "$core" --max-sessions 100
```

The script syncs the home, asks `platform` for its schedule with this pair, and passes all 64 IDs to `bin/arc run platform <64 ids> --max-sessions 100 --desk-commit "$desk" --core-commit "$core"`.

**Pass.** Baseline and candidate each passed 32/32. Every requirement was available. No attempt failed or returned unknown. Each scheduled question ran once per condition. I matched all 64 saved commands and definition hashes to `universes/evaluations/platform.json`, checked the two repository hashes in every attempt and confirmed exit 0, zero model requests and a correct grade for each.

| question | baseline | candidate@62f09ab2c3de+8c470b69fa53 |
|---|---|---|
| b1-caps | pass | pass |
| b1-desk-run | pass | pass |
| b1-interrupt | pass | pass |
| b1-no-energy | pass | pass |
| b1-npm-test | pass | pass |
| b1-old-paths | pass | pass |
| b1-replay | pass | pass |
| b1-totals | pass | pass |
| b1-two-drivers | pass | pass |
| b2-changed-byte | pass | pass |
| b2-fake-tokens | pass | pass |
| b2-fresh-clone | pass | pass |
| b2-integrity-tests | pass | pass |
| b2-missing-scorer | pass | pass |
| b2-missing-trace | pass | pass |
| b2-no-secrets | pass | pass |
| b2-planted-reference | pass | pass |
| b2-retries | pass | pass |
| b2-tool-results | pass | pass |
| b3-browser | pass | pass |
| b3-energy-migration | pass | pass |
| b3-judgement-tests | pass | pass |
| b3-line-96 | pass | pass |
| b3-no-compat | pass | pass |
| b3-rescore | pass | pass |
| b3-workbench | pass | pass |
| b4-browser | pass | pass |
| b4-composition | pass | pass |
| b4-grid | pass | pass |
| b4-input-reversal | pass | pass |
| b4-tests | pass | pass |
| b4-unseen | pass | pass |

### 4 · Comparison and integrity

**Pass.** Both the desk and the agent-facing key returned an empty regression list. All seals verified.

```sh
node trials/platform/regressions.mjs candidate@62f09ab2c3de+8c470b69fa53
# {"regressions":[]}
bin/arc ask platform evaluationRun '{"view":"verify"}' | jq .counts
# {"contaminated":0,"ok":64,"red":0,"unknown":0}
bin/arc ui 0
```

I opened `/#/desk/platform` in Chromium, selected `baseline` under From, selected the candidate under To and opened **Regressions**. The two columns showed 32/32 each. The difference was zero.

```text
baseline vs candidate@62f09ab2c3de+8c470b69fa53 0 matches Regressions · 0
Candidate tally 32/32
No regressions. No task matched less often under the challenger.
```

I ran `bin/arc sync` again in the regular checkout with the same `ARC_DATA_DIR` and repeated the integrity and browser checks. The results matched. The local run, logs and screenshots are under `data/platform-05/` and are excluded from version control. To reopen the saved comparison from this checkout, run `ARC_DATA_DIR="$PWD/data/platform-05/home" bin/arc ui 0` and open `/#/desk/platform` at the printed address.

## Observed

### Desk and archived material

At `a2fbb0e` the first 5c verification passed, but the Results grid broke long commit labels into fragments. Opus changed the headings to wrap at the @ sign and keep the full identifier in the title. The final verifier passed the journey and all five existing browser trials on the first run. The committed worker tree and the integrated clone matched, apart from the verifier's separate verdict file.

The second checkpoint encountered a path error for `docs/01-evidence.md`, already moved in the first checkpoint. I used a temporary copy of `scripts/flow` that retained all ownership checks and skipped absent paths at staging. Only the two UI files and the 5c hand-off changed in that checkpoint. The repository workflow is unchanged.

In the scratch run from the 5a verifier, the desk listed all four failures. Opening `b2-fake-tokens` showed the correct baseline attempt and the incorrect candidate attempt. I then opened the incorrect attempt `eval-144aa21cc469e48ab20fb893c1847a2b` in the inspector. This supplied the non-empty case missing from the six-slot browser journey. The journey compares three questions across two conditions, so its overall difference says `missing slots`.

I compared all 41 archived files with their originals at `5b6fd13` after stripping inline link destinations. No other text changed. The eight unresolved links in the archive already failed at the pre-split arc-object commit `2c9ebce`. I matched each source file and target filename under `docs/eval-desk/` there against `docs/archive/` here. Neither checkout has `src/runs/`. The [5c verdict](05c-verdict.md) lists the affected files.

### Legend measurement

I checked that [the 5b hand-off](05b-handoff.md) recorded the real rate as unknown at the worker checkpoint. The 13 files in the trial's before directory matched the original meanings byte for byte. I compared them with `for m in keys/*/meaning.md; do cmp "$m" "$worker/trials/legend/before/${m#keys/}"; done` from `e5fcb8f`, where `worker` was the 5b checkout.

With separate approval I ran the following commands concurrently in a clean clone of `3372d34` beside core `a44ed73`. Both arms used the same code and tasks. Only the meanings differed. The output directory is local and ignored.

```sh
out="$HOME/code/eval-desk/data/platform-05-3372d34"
mkdir -p "$out"
node --disable-warning=ExperimentalWarning trials/legend/run.ts --arm before --repeat 3 --out "$out/before.jsonl" &
node --disable-warning=ExperimentalWarning trials/legend/run.ts --arm after --repeat 3 --out "$out/after.jsonl" &
wait
```

The model was `openai-codex/gpt-6.1-sol`. Each cell counts sessions that asked for source or markdown before the first successful ask of a key listed in the task's `answeredBy`. I checked all 48 ordered ask sequences against the receipt and link databases. All 48 included an answering ask.

| Task | Before, out of 3 | After, out of 3 |
|---|---:|---:|
| worst-case | 3 | 3 |
| question-format | 0 | 0 |
| grade | 1 | 2 |
| assessments | 0 | 0 |
| most-input | 0 | 2 |
| integrity | 3 | 2 |
| schedule | 0 | 0 |
| workbench | 3 | 3 |
| **Fetch rate** | **10/24 (41.7%)** | **12/24 (50.0%)** |

An answering ask does not establish a correct final answer. All six worst-case sessions chose `step4Spike` from experiments. The scripted task searches arcs listing `evaluation` and expects `energyTransfer`. On most-input, all three after answers identified `transfer-2-daily-revised-2` at 16,226 tokens. The literal check misses the comma in the formatted number. Two before answers chose another attempt at 9,870.

## Inferred

The real run shows no reduction in fetch rate. Three repeats per task leave considerable uncertainty about the effect of wording. The scripted check establishes that the task can be solved through `find`, `experiment` and `observation`. Codemode scripts see the added IDs from `arc_hold`. They can read the legend through `find` with `view:"arc"`.

## Unknown

This trial does not separate the effect of seeing a legend from the effect of its wording. The receipt counter cannot establish whether the model read a line.

## Changed

5a added `src/evaluation/drivers/check.ts`, `universes/evaluations/platform.json`, the local fixture tests and `trials/platform/`. It extended the shared attempt, command, offline runner, verification and usage code, the evaluation, evaluationRun and score keys, the catalog assertion and the Warehouse browser trial. The sole additional primitive is the check driver. A command at a pair of repository commits needs two checkouts, dependency installation, a timeout and the process exit status. Neither model driver runs that subject. The driver writes ordinary attempts and the field scorer grades the boolean `passed`. The regression list uses the existing experiment comparison by task.

5b changed the 13 evaluation key meanings and added `test/legend.test.ts` and `trials/legend/`. H3 and the desk use existing key descriptions. The trial composes conversation links and receipts. It is an offline analysis of the harness and needs no desk control or new key.

5c added the definition view, evidence status for verified attempts and a regression list with drill-down in `src/ui/`. It also adjusted long comparison headings, added `trials/browser/journey.mjs`, reorganized `docs/` and updated `AGENTS.md` and `GLOSSARY.md`. The desk reads definitions through `evaluationRun` and `questions`, reads evidence through `observation`, and asks `experiment` for task comparisons and their members. The same evaluation command handles grants from the CLI, agent and desk. Definitions remain files. No new key, runner or core export was needed for the UI.

## Disputed checks

I accept the [5a verifier's failure on check 3](05a-verdict.md). At `beddfb5` the unmodified candidate and baseline passed 32/32 each. Removing the record seal check at `f1c7821` turned four questions red. Fake tokens and a changed answer both break the same seal. The integrity suite runs both tests, and the full suite runs the integrity suite. Reporting only fake tokens would hide three genuine failures. The checks remain unchanged. The verifier reproduced the worker's finding without the unrelated Warehouse failure.

The worker's first candidate `52a6170` failed the Warehouse trial when a second Runs control appeared. The updated locator selects Warehouse with both entries visible. The analysis trial failed once at `8968b6a` with a script error at `analysis.mjs:97`. The original failure remains in [5a's hand-off](05a-handoff.md). Three direct reruns, the platform repeat and the clean verifier passed. The cause of the intermittent failure remains unknown.
