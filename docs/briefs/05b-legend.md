# 5b · The legend and the fresh-agent check

**Outcome.** An agent holding an evaluation arc can act from its legend lines alone, without first fetching each key's `source` and `markdown`.

Part of [brief 5](05-platform.md); shared rules in [README.md](README.md). Model: Claude Opus. Task `p5b`.

**Owns:** `keys/*/meaning.md` in this repository, `test/legend.test.ts`, `trials/legend`.

## Background

In the working set (H3), each key shows one legend line: the first line of its `meaning.md`. In milestone 6, every consumer fetched `source` and `markdown` before acting, which means the legend didn't say enough to act on. See `docs/round-2/outcome.md` and `docs/research/06-agent-access.md` for what they fetched and why.

## What to build

1. **Rewrite the first line of each evaluation key's `meaning.md`** (`evaluation`, `evaluationRun`, `questions`, `score`, `judgement`, `rubric`, `experiment`, `observation`, `localRun`, `scriptScore`, `recordedAttempts`, `spikeGuide`, `spikeScore`). It says what to ask for and what comes back: the arguments that matter and the shape of the answer. The rest of the file can carry detail. Core keys in arc-object are out of scope.
2. **Measure the fetch rate.** Define it: across a set of tasks, the share of tasks where the agent asked a key for `source` or `markdown` before its first ask that answered the task. Count it from receipts (`asked` on the conversation arc), not from transcripts.
   - **Offline:** a scripted faux-provider run can't show behaviour change, but it proves the counter works. `test/legend.test.ts` scripts two sessions, one that fetches first and one that doesn't, and checks the counts.
   - **Real model:** the before/after measurement needs one. No paid runs, so write the exact command and the task set in `trials/legend/` and stop. The orchestrator asks the human whether to run it. Report the rate as unknown until it is run.

## Acceptance checks

1. `npm test` passes, including `test/legend.test.ts`.
2. **Fresh-agent check, scripted.** A codemode agent driven by the faux provider holds only `home` and is given this task: find the evaluation with the largest input difference between two conditions at equal score, open the worst case and return a selection. It succeeds using only `find`, the evaluation keys and `arc_run`, and asks no key for `source` or `markdown`. The test asserts both from receipts.
3. Every evaluation key's legend line, as `renderWorkingSet` produces it at H3, names at least one argument and the answer's shape. Paste the before and after lines.
4. `trials/legend/` holds the real-model measurement as a runnable command with its task set, and the hand-off states the fetch rate as unknown.
