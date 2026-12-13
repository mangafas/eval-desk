# 5c · Desk journey and docs

**Outcome.** One person can define-to-compare an evaluation in the desk, and the docs describe what's there in four places.

Part of [brief 5](05-platform.md); shared rules in [README.md](README.md). Model: Claude Opus. Task `p5c`, started after `p5a` and `p5b` are integrated.

**Owns:** `src/ui`, `src/desk`, `docs` (except `docs/briefs`), `GLOSSARY.md`, `AGENTS.md`, `trials/browser`.

## What to build

1. **The desk journey.** In the UI, one person can do all of the following, each through the backend call an agent would use (an `ask`, or `/api/run` → `runLocal`):
   - open an evaluation definition and see its questions, driver and conditions, including `platform` and its `check` driver
   - start a run under a grant
   - watch state and usage
   - open an attempt and its integrity mark
   - add a judgement
   - compare two conditions, then open the members behind a difference, including `platform`'s regressions.

   Much of this exists from briefs 1, 3 and 4. Start with an inventory: for each step, the page, the control and the call it makes, or "missing". Build only what's missing. Definitions stay as files. The desk shows them and doesn't edit them.

2. **Docs.** Reduce `docs/` to:
   - `README.md`: the concepts (subject, driver, definition, attempt, judgement, selection, measure, grant), the two-repository layout, and the paths to define, run, inspect, judge and compare, each as a CLI line, an agent call and a desk step
   - `configure.md`
   - `attempt.md` (add `requests` and the seals from brief 2)
   - `briefs/`
   - `FLOW-TASKS.md`.

   Move everything else to `docs/archive/`, unchanged, and fix the links into it. Update `GLOSSARY.md` and the layout section of `AGENTS.md` to match the code.

## Acceptance checks

1. `npm test` passes.
2. **The journey runs in a browser.** A new `trials/browser/journey.mjs` performs every step above on a fresh desk home, with a faux provider. It asserts each step's backend receipt or run record, and saves one screenshot per step. Paste the output. Set `ARC_PLAYWRIGHT` as `docs/archive/operate.md` describes.
3. The existing browser trials (`subjects`, `judgements`, `analysis`, `gap`, `check`) still pass. `check.mjs` has failed once on a timeout and then passed. If it does that, rerun it unchanged once and report both runs.
4. `docs/` holds only the files listed, plus `archive/`. A link checker over `docs/`, `AGENTS.md` and `GLOSSARY.md` finds no broken relative links, except the ones into `src/runs/` that were already broken before the split, listed by file.
