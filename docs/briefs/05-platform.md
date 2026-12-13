# 5 · Agent interface, desk journey, platform eval · orchestrator

**Outcome.** A fresh agent and a fresh person can each define, run, inspect, judge and compare an evaluation with nothing but the platform in front of them. The platform also evaluates itself: every acceptance check from briefs 1–4 becomes a question in an evaluation that runs on the platform.

This brief is for the **orchestrator**. The work is split into three worker briefs, each a task for one fresh agent:

| Task | Brief | Depends on |
|---|---|---|
| `p5a` | [5a · The `check` driver and the platform evaluation](05a-check.md) | — |
| `p5b` | [5b · The legend and the fresh-agent check](05b-legend.md) | — |
| `p5c` | [5c · Desk journey and docs](05c-journey.md) | `p5a`, `p5b` |

Shared rules, the attempt contract and the hand-off format are in [README.md](README.md).

## Models

- **Orchestrator:** Astra 6.3. It plans, starts tasks, launches the workers and verifiers, integrates, and writes this brief's hand-off. It does not implement a worker brief itself.
- **Workers and verifiers:** Claude Opus (`claude-opus-5-5`) in Claude Code, one fresh session per task, started in the task's worktree:

  ```sh
  worktree="$(FLOW_AGENT=<you> scripts/flow task path p5a)"
  (cd "$worktree" && claude --model claude-opus-5-5)
  ```

  Give the worker only: "Read `AGENTS.md`, `docs/briefs/README.md`, then `docs/briefs/05a-check.md`. Do that brief." Don't paste this brief or other workers' hand-offs into a worker's session.

## Why the platform evaluates itself

Each of briefs 1–4 has its own verifier, but none of those verifiers sees the integrated system. Turning their checks into one evaluation gives three things:

- **Integration.** It re-runs every earlier check against the combined commit, where interactions between briefs show up.
- **A permanent gate.** Every future brief adds its acceptance checks as new questions. "Done" means the platform evaluation shows no unexpected red at the hand-off commit, compared against the last integrated commit, and the desk keeps that history.
- **A real subject that isn't Arc.** A repository at a commit, run through drivers, attempts, integrity checks, judgements and comparison.

## Two repositories

Since the split, the platform is this repository (eval-desk), and it needs arc-object checked out beside it (`file:../arc-object`). That changes two things the original brief assumed:

- **A commit is a pair.** A platform condition names an eval-desk commit and an arc-object commit. The `check` driver clones both side by side.
- **The baseline is after the split.** The integration commit of briefs 1–4 (arc-object `2c9ebce`) predates eval-desk, so its checks can't run in the current layout. The baseline is **eval-desk `a883ae4` with arc-object `a44ed73`**, the first commits of the split. They hold the same code and pass the same 93 tests.

A worker needs a core change only if composition truly fails. It then stops and writes the case. The orchestrator makes or assigns the change in arc-object through arc-object's own `scripts/flow`, free of evaluation terms, and records both commits in the hand-off.

## Running it

1. From a clean `main` in eval-desk, start `p5a` and `p5b` with the ownership in their briefs, `--harness claude-code`. Launch both workers.
2. When a worker completes, launch a **verifier** (Opus, fresh session, a new temporary clone at the task's head with arc-object beside it at the pair's commit). Use the verifier prompt in [README.md](README.md), and have it write `05a-verdict.md` (or `05b-`, `05c-`). Integrate only on a verdict with no failures, or failures you accept in writing in your hand-off.
3. Integrate `p5a` and `p5b` one at a time. Run `npm test` on `main` after each integration.
4. Start `p5c` from the integrated `main`, then verify and integrate it the same way.
5. Run the final checks below yourself on integrated `main` and write `05-handoff.md`.

Use `scripts/flow` for everything, as `AGENTS.md` says. A worker that goes red follows "When a check goes red" in the README. Send it back with the verdict once. After a second failure on the same check, stop that task and record it in your hand-off instead of fixing it yourself.

**Ask the human** before any paid or real-model run. `p5b` leaves one ready to run.

## Primitive budget

The `check` driver is the one addition across all three tasks. The case for it is the platform evaluation itself: a subject that is a command at a commit pair, which neither `arc-pi` nor `model` can run. Anything else needs the written case from the README.

## Final acceptance checks

Run on integrated `main`, from a clean side-by-side clone of both repositories.

1. `npm test` passes in both repositories.
2. Every worker verdict (`05a-`, `05b-`, `05c-verdict.md`) is present and has no unaccepted failure.
3. `bin/arc run platform <all ids> --max-sessions 100` with baseline as above and candidate at the final integrated pair. Paste the per-question results. Every question that passed under baseline passes under candidate, unless explained under **Disputed checks**. Every `unknown` names its missing requirement.
4. The desk opened on that run shows the baseline-vs-candidate comparison, and its regressions list is empty.

## Hand-off

`docs/briefs/05-handoff.md` in the README's format, plus: the task table with each task's final commit, its verdict and anything you accepted, the arc-object commits used, and any core change with its case.
