# 5a · The `check` driver and the platform evaluation

**Outcome.** The platform runs its own acceptance checks as an ordinary evaluation, and a regression shows up as red against a baseline.

Part of [brief 5](05-platform.md); shared rules in [README.md](README.md). Model: Claude Opus. Task `p5a`.

**Owns:** `src/evaluation/drivers/check.ts`, `src/evaluation/command.ts`, `src/evaluation/attempt.ts`, `universes/evaluations/platform.json`, `test/platform.test.ts`, `trials/platform`.

## What to build

1. **The `check` driver.** It runs one command named in the definition, for one question, against a condition that names a commit pair: `{deskCommit, coreCommit}`. It records the exit code, the last 50 lines of output and the elapsed time as the attempt. No model is involved, so `responses` is empty and usage is zero, not unknown.
   - **Commands come only from the reviewed definition.** A grant can choose IDs, never commands.
   - **Clones:** clone eval-desk and arc-object side by side into a temporary folder, at the condition's commits, and run `npm ci` in both. Do this once per condition per run and reuse it across questions. Delete it when the run ends, including a failed or interrupted run.
   - **Each command runs with a timeout** from the definition. A timeout is a failed attempt with the reason.
   - **Requirements:** a question may name a requirement in `given`, such as a browser, the historical spike source or the local Energy data. When it isn't available, the attempt is `unknown` with that requirement named, never a fail. The host grant says what is available.

2. **`universes/evaluations/platform.json`.**
   - **Questions:** every acceptance check from briefs 1–4 that can run offline, each with its command and timeout. Read each brief's checks, its hand-off and its verdict, where there is one. Restate any path that moved in the split. Browser checks use `trials/browser/*.mjs` and need a browser.
   - **Conditions:** `baseline` = eval-desk `a883ae4` with arc-object `a44ed73`, and `candidate`, whose pair the grant supplies at run time. Freezing the candidate would defeat the gate. Say in `evaluation`'s report how a caller sets the candidate pair.
   - **Scoring:** the field scorer on `{passed: true}`.

3. **Comparison.** `experiment` (or the existing compare view) on `platform` lists the questions that passed under baseline and failed under candidate as **regressions**. Compose this from existing keys if you can. If you can't, write the case.

## Acceptance checks

1. `npm test` passes, including a new `test/platform.test.ts`. It runs the driver on a local two-commit fixture repository pair, offline, and checks pass, fail, timeout, unknown-requirement and clone cleanup.
2. **The platform evaluation runs.** `bin/arc run platform <all ids> --max-sessions 100`, with candidate set to this task's head and arc-object `a44ed73`. Paste the per-question results. Every question that passes under baseline passes under candidate. Every `unknown` names its requirement.
3. **The gate catches a regression.** In a scratch flow task, revert brief 2's seal check in `src/evaluation/verify.ts`, and run the platform evaluation with that commit as candidate. The fake-tokens question goes red and is the only regression in the comparison. Discard the scratch task with `scripts/flow task abandon`.
4. **The platform evaluation is ordinary data.** Through `bin/arc ask` only, find `platform`, select its questions that were red in any run, and open one attempt's output. Paste the commands and outputs.
5. No temporary clone is left behind after checks 2 and 3: list the temp folder before and after.
