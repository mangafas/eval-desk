# 5c · hand-off

Task `p5c`, base `5b6fd13`, with arc-object `a44ed73` beside it. Host requirements for the browser trials:

```sh
export ARC_PLAYWRIGHT=$HOME/code/arc-projects/desk-kit/node_modules/playwright/index.mjs
export ARC_SPIKE_ROOT=$HOME/code/arc-core/tools/arc-object       # judgements, analysis
export ARC_EVIDENCE_DATA=$HOME/code/eval-desk/data
```

## Checks

1. **Pass.** `npm test`, exit 0:

   ```text
   # tests 57
   # pass 56
   # fail 0
   # skipped 1
   ```

   The skipped test is brief 3's `published Energy totals…`, which skips without `data/energy-evaluator`, as before.

2. **Pass.** `ARC_PLAYWRIGHT=… node trials/browser/journey.mjs /tmp/p5c-journey/shots`, exit 0. The trial uses a fresh desk home (`home.json` with the evaluations population only), the scripted offline driver for Warehouse and no provider. Before the browser opens, it runs `bin/arc run platform` on 6 slots: `b1-old-paths`, `b2-no-secrets` and `b4-grid` at `baseline` and at `candidate@5b6fd135f341+a44ed737922f`. Both are commits on `main` (`a883ae4`, `5b6fd13`) with arc-object `a44ed73`, so they are reachable in a fresh clone. The trial captures every `POST /api/ask` and `/api/run` the page makes. It asserts each ask's receipt (`status: ok`, the key) and checks each value or run record against `bin/arc ask`.

   ```text
   setup · platform 6 slots at baseline and candidate@5b6fd135f341+a44ed737922f
   1 · definition · platform · driver check · conditions baseline, candidate · 32 questions · revision 9f15cdce9acd
       /tmp/p5c-journey/shots/1-definition.png
   2 · run · POST /api/run {"action":"evaluate","arc":"warehouse","id":"eval-370674fc09a1de14ef4851b9cd41503d","grant":{"maxSessions":1}} → eval-370674fc09a1de14ef4851b9cd41503d · state completed
       /tmp/p5c-journey/shots/2-run.png
   3 · usage · stock · guide · repeat 1 · completed · Session limit 1 · 1183 input tokens · $0 · usage table input 1183
       /tmp/p5c-journey/shots/3-usage.png
   4 · attempt · eval-370674fc09a1de14ef4851b9cd41503d · abstained · integrity ok
       /tmp/p5c-journey/shots/4-attempt.png
   5 · judgement · POST /api/run review → judgement.warehouse.5ac7582ddeabed8755da4c93d3c49fa7 · 2/2
       /tmp/p5c-journey/shots/5-judgement.png
   6 · regressions · baseline → candidate@5b6fd135f341+a44ed737922f · difference missing slots · regressions []
       /tmp/p5c-journey/shots/6-regressions.png
   7 · members · candidate@5b6fd135f341+a44ed737922f · b1-old-paths correct, b2-no-secrets correct, b4-grid correct · opened eval-0fdaad303a3b119bbc4faa24f47852b3 exit 0
       /tmp/p5c-journey/shots/7-members.png
   journey · 6 steps · screenshots in /tmp/p5c-journey/shots
   ```

   What each step asserts:
   1. The **Details** tab shows the driver `check`. It lists the conditions in `evaluationRun {}` order, with `candidate` shown as `set by the grant`, and shows all 32 questions. The `evaluationRun` value equals `bin/arc ask platform evaluationRun`.
   2. The `/api/run` request carries `grant: {maxSessions: 1}`, and its id is the scheduled slot.
   3. The list shows the state, caps and input tokens from the `evaluationRun {view:"list"}` receipt. The Usage table's input matches them.
   4. The inspector's `data-integrity` equals the `state` that `evaluationRun {view:"verify"}` gives for the attempt, which is `ok`.
   5. The review's `/api/run` id equals the judgement that `bin/arc ask warehouse judgement` returns.
   6. The regressions listed in the desk equal those from the same `experiment` ask made through the CLI. The difference text equals the grid receipt's comparison. The challenger column's members equal the members receipt. The opened attempt is a `check` attempt at the candidate's desk commit.

   Step 6 has two screenshots, one for the regressions and one for the members.

3. **Pass.** Each trial ran once with the variables above, from `/tmp/p5c-journey/*.log`:

   ```text
   == subjects   exit 0  Warehouse access · 0 runs → stock · guide · repeat 1 · completed · Session limit 1 · 1183 input tokens · $0
   == judgements exit 0  spike-96-3daaeae35c01b8df judgement.step4Spike.5aa1a9b227ca694b747f7f130d8d59a5 56/72 → 57/72 · 1 disagreement · Run again disabled
   == analysis   exit 0  Substitution labelled. Agent → URL [ 'C2-human' ] → stale → explicit refresh.
   == gap        exit 0  "output": "sha256:53bdd968b5c128af234b3a3d43e5dae41c4008b4d14211367f1854ed09300cdd"
   == check      exit 0  screenshots: '…/desk-platform.L0JKstCGjH/p5c2-screens'
   ```

   `check.mjs` passed on its first run, so it was not rerun.

4. **Pass, with the listed exceptions.** `ls docs` gives `FLOW-TASKS.md README.md archive attempt.md briefs configure.md`. The link checker is below. It resolves every relative markdown link outside code fences in `docs/**/*.md`, `AGENTS.md` and `GLOSSARY.md` against the file system:

   ```js
   import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
   import { dirname, join, resolve } from "node:path";
   const files = ["AGENTS.md", "GLOSSARY.md"];
   const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) walk(p); else if (p.endsWith(".md")) files.push(p); } };
   walk("docs");
   let broken = 0, checked = 0;
   for (const f of files) {
   	const text = readFileSync(f, "utf8").replace(/```[\s\S]*?```/g, "");
   	for (const [, target] of text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
   		if (/^[a-z]+:|^#|^mailto:/i.test(target)) continue;
   		const path = decodeURIComponent(target.split("#")[0]);
   		if (!path) continue;
   		checked++;
   		if (!existsSync(resolve(dirname(f), path))) { broken++; console.log(`${f}\t${target}`); }
   	}
   }
   console.log(`${files.length} files · ${checked} relative links · ${broken} broken`);
   ```

   ```text
   docs/archive/HANDOFF.md	../../../src/runs/worker.py
   docs/archive/research/02-grading.md	../../../../src/runs/worker.py#L105
   docs/archive/research/04-architecture.md	../../../../src/runs/read.py
   docs/archive/research/05-execution.md	../../../../src/runs/worker.py
   docs/archive/research/05-execution.md	../../../../src/runs/read.py
   docs/archive/research/05-execution.md	../../../../src/runs/provider.py
   docs/archive/research/composition.md	../../../../src/runs/read.py
   docs/archive/research/composition.md	../../../../src/runs/command.ts
   63 files · 277 relative links · 8 broken
   ```

   All 8 point into `src/runs/`. They were already broken before the split, as the brief notes. Resolved from the files' original locations, their unchanged text points to `src/runs/` one level above the repository, which does not exist. The retargeting kept them pointing to the same place, so each one now has one more `../`. I ran the checker only after the move, so I have no pre-move run to show. The claim rests on resolving each link by hand from its original location.

## Observed

- **Inventory before building.** For each journey step: the page, the control and the call it makes.

  | Step | Before this task | Now |
  |---|---|---|
  | Definition, driver, conditions | Details listed the conditions' descriptions only. No driver and no questions | **Added.** Details → definition section, through `evaluationRun {}` and `questions {}` |
  | Start a run under a grant | Model evals → Runs → Run offline. `/api/run` evaluate with `{maxSessions:1}` | unchanged |
  | State and usage | Runs list (state, caps, tokens) and the Usage tab (`experiment` by condition) | unchanged |
  | Attempt and integrity mark | Inspector through `observation`. The mark appeared only when the state was not ok | **Added** an `Evidence ok` mark |
  | Judgement | Inspector → reviewer form → `/api/run` review | unchanged |
  | Compare and open members | From/To selects, the difference, and column counts opening `members` | unchanged |
  | Regressions | missing | **Added.** `Regressions · n` → task list → members → inspector, composed from `experiment` (`by:["task"]`, `measures:["correct"]`, negative difference) |

- On `main` there is no pair with a real `platform` regression. The earlier one (`b1-desk-run` at `52a6170`) was on a worker checkpoint that has since been cleaned. The journey therefore shows an empty regressions list, `Regressions · 0`, which is also what final check 4 of brief 5 expects. The mechanism with a non-empty list was exercised by hand at `52a6170`, before that commit was ruled out. The result was `Regressions · 1` → `b1-desk-run` → its baseline and candidate attempts. That result is not in the trial.
- The journey's comparison shows `missing slots` rather than a number, because only 3 of the 32 questions were scheduled. `experiment` gives no difference while slots are missing, and the desk shows that reason as it is.
- A candidate run without `ARC_PLAYWRIGHT`, on a question that requires `browser`, records `unknown`. `experiment` then reports `missing slots`, not a regression. Reproduce it in a scratch home by running `b1-desk-run` for a candidate with `ARC_PLAYWRIGHT` unset.
- The platform setup takes about 20 s. The whole journey takes about 40 s.

## Inferred

- The regression list in the desk and `trials/platform/regressions.mjs` make the same ask, so they agree whenever the snapshot is the same. With a non-empty list, the journey asserts this only in the case run by hand at `52a6170`.

## Unknown

- Whether the journey's platform setup works without a warm npm cache. `npm ci --prefer-offline` ran here with a warm cache, the same as in p5a.

## Changed

- `src/ui/workspace.js`:
  - the definition section in Details, for `kind: "evaluation"` (`showDefinition`)
  - the `Regressions · n` button and dialog (`loadRegressions`, `openRegressions`). Members open in the existing inspector. The `b4-grid` grep still finds nothing.
- `src/ui/views.js`: `integrityPanel` shows `Evidence ok` for a verified attempt.
- `src/ui/desk.css`: adds the style for that ok mark.
- **Added** `trials/browser/journey.mjs`.
- **Docs:**
  - `docs/` now holds `README.md` (rewritten: the concepts, the two repositories, and define, run, inspect, judge and compare, each as a CLI line, an agent call and a desk step), `configure.md` (adds the `check` driver and the Details view), `attempt.md` (adds `requests`, the `check` fields and seals), `briefs/` and `FLOW-TASKS.md`.
  - Moved unchanged into `docs/archive/`: `01-…07-*.md`, `HANDOFF.md`, `audit.md`, `binding.md`, `campaign.md`, `inventory.md`, `market-research.md`, `minimum.md`, `operate.md`, `protocol.md`, `research/` and `round-2/`. The old `docs/README.md` index is now `docs/archive/README.md`.
  - The only edits to moved files are relative link targets. Each target was resolved from the file's old location and made relative to the new one. One target, `research/composition.md` → `arc-object/GLOSSARY.md`, was already broken because that glossary moved into this repository at the split. It now points to `GLOSSARY.md` here.
  - `docs/briefs/03-judgements.md` and `04-analysis.md`: only links retargeted, into `archive/`.
- `GLOSSARY.md`: adds subject, driver, definition, seal, selection, measure, regression and grant.
- `AGENTS.md`: the layout section now matches the code.
- **No primitive was added.** The regressions list and the definition view compose existing keys (`experiment`, `evaluationRun`, `questions`).

## Disputed checks

None.

## Review fix · long condition headers

**Observed.** At 1540×1000, `platform`'s Results grid with several `candidate@<desk12>+<core12>` columns wrapped each header every few characters (`data/platform-05/red-comparison.png`).

**Changed.** Each grid header now splits the condition name before `@` into two lines (`candidate` / `@f1c7821a110d+…`). Each line stays on one line and truncates at 9em with an ellipsis. The button's text and `title` hold the full name: the title had shown only the label, and now shows the name, then the label when it differs. Edits: `src/ui/workspace.js` (header markup) and `src/ui/desk.css` (`.condition-part`). Names without `@` render as before.

**Evidence.** Run on a copy of `desk-platform.L0JKstCGjH/red-home`, with `compare.mjs` copied beside it:

```text
$ ARC_DATA_DIR=<copy>/home node <copy>/compare.mjs candidate@f1c7821a110d+a44ed737922f red
b1-npm-test · 1 → 0 matches
b2-integrity-tests · 1 → 0 matches
b2-fake-tokens · 1 → 0 matches
b2-changed-byte · 1 → 0 matches
[ 'b2-fake-tokens · baseline #1 · correct · eval-4852e4487730eefb9ac4be3ff2547fcf',
  'b2-fake-tokens · candidate@f1c7821a110d+a44ed737922f #1 · incorrect · eval-144aa21cc469e48ab20fb893c1847a2b' ]
```

The screenshot is `/tmp/p5c-journey/fixed-red-comparison.png`. It shows three columns, `baseline`, `candidate @beddfb5b065c…` and `candidate @f1c7821a110d…`, each two lines high. The headers as read in the browser, same home and viewport:

```text
[{"text":"baseline","title":"baseline · Sort by misses","height":16.19},
 {"text":"candidate@beddfb5b065c+a44ed737922f","title":"candidate@beddfb5b065c+a44ed737922f · Sort by misses","height":32.38},
 {"text":"candidate@f1c7821a110d+a44ed737922f","title":"candidate@f1c7821a110d+a44ed737922f · Sort by misses","height":32.38}]
```

Rerun after the fix:
- `npm test`: pass 57, fail 0.
- `trials/browser/journey.mjs`, `analysis.mjs`, `judgements.mjs` and `subjects.mjs`: exit 0.
- `b4-grid` grep over `workspace.js`: no match (exit 1).
