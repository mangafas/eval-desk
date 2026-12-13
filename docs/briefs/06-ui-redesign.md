# 6 · Redesign Eval Desk

**Minimum context, maximum knowledge.** A researcher opening the desk cold can tell what was tested, what changed, whether the comparison is trustworthy and where to look next. They can challenge a result all the way down to the evidence, then return to the same question.

**The current design is obsolete.** Start from a blank page. Reconsider the information architecture, language, visual system and interaction model together. The existing pages, navigation, nested sections, grid, inspector, labels and styling have no presumption of survival. Inventory the capabilities and data contracts they expose. A restyle of the current screens fails this brief.

Task `p6` follows [5](05-platform.md). Read [the shared rules](README.md) and [the principle in core](../../../arc-object/AGENTS.md). Begin with the owner interview below.

## 1 · Get design examples from the owner

**Before proposing layouts or writing UI code, ask the owner for examples.** Start with one concrete request.

> Show me a screen where you can tell at a glance what deserves your attention. What did your eye go to first, and what could you do next?

A screenshot, link, sketch, recording or walkthrough of a familiar product works. Ask for a particular moment in use. For an interaction, ask to see what happens before and after the action. Accept examples from any domain.

Work through the remaining aspects in small rounds. Ask only about gaps. One example can cover several aspects.

| Aspect | Ask the owner to show |
|---|---|
| Orientation and navigation | A place where you can scan many things, pick one and always know how to get back. |
| Visual character | Typography, spacing, density, colour and emphasis you would enjoy working with for hours. Which detail would you avoid? |
| Comparison | A table, chart or interaction that makes a small but meaningful difference easy to spot. |
| Investigation | How you move from a headline into a record, compare two pieces of evidence and keep your place. |
| Running work | How you choose what to run, understand the commitment, track progress and recover from interruption. |
| Judgement | How you review an answer, record disagreement and see what changed as a result. |

For each example, capture the specific detail the owner values, what to leave behind and the decision it informs. Keep the owner's words separate from your interpretation. Record these notes in `docs/briefs/06-direction.md`. Keep private source material out of the repository.

**Wait for actual examples.** Never fill gaps with agent-selected references, the current UI or assumptions about taste. The owner can explicitly leave an aspect to the designer. Resolve conflicting examples by asking which behaviour matters in the concrete case. A verifier reads the recorded decisions and skips the interview.

## 2 · Design the experience

Sketch two materially different ways to organise the same investigation. Use the Energy case below. Show the first view, the move into a comparison, one supporting record and the return path. Explain what each direction makes obvious, what it hides and what someone must learn. Two colour schemes on the same layout count as one direction.

Review both with the owner. Record the chosen direction and any changes they ask for. Before building out the rest, walk through a working version of that journey with real records at the owner's usual window width. Check the design against the examples with the owner while the structure is still easy to change. Carry the same language, typography, controls, spacing, focus behaviour and interaction rules across the whole desk.

### What the design must answer

These are questions a person brings to the desk. The designer decides how many screens they need.

- **What deserves attention?** Distinguish work ready to run, work in progress, incomplete evidence, failures and completed comparisons. Let the researcher scan across evaluations without reading a table for each one.
- **What changed?** Name both sides, the population, the measure, the direction of change and the coverage. Make regressions, improvements and trade-offs easy to find. Keep the selected tasks when the measure changes.
- **Can I trust this?** Open a value to its contributing records. Compare expected and observed answers, inspect inputs, trace, provenance and integrity, then review or rescore. Keep the original judgement and any disagreement visible.
- **What can I do next?** Make the definition, conditions, available runs, grant limits, history and usage discoverable. Distinguish opening saved work, rescoring and starting a fresh run before anyone commits resources.

For each direction, list what a newcomer must know to reach the first useful answer, what they can learn on demand and what they can safely ignore. Try removing one concept and one interaction. Keep them only if removing them makes a real task harder.

Remove repetition. Give frequently used actions a short path. Keep full identifiers, raw records and equivalent Arc requests recoverable on demand. Keep any uncertainty that could change the conclusion alongside the result. A polished screen that hides missing data fails.

## 3 · Prove it with real decisions

| Investigation | Evidence the researcher must be able to recover |
|---|---|
| [Energy Transfer 2](../../trials/energy/transfer/RESULTS2.md) · Should we adopt the revision? | Both designs got 24/24 fields right across six attempts each. Opening input fell 27.7%, cumulative input rose from 63,995 to 77,249 tokens and estimated cost fell 14.5%. Under the [study rule](../../trials/energy/transfer/plan2.md), keep the original. Let the reader inspect both attempts for one question and repeat, and distinguish the observed trade-off from a causal explanation. |
| [Platform acceptance](05-handoff.md) · Did anything break? | On the saved Brief 5 comparison, each side passed 32/32 checks. Show zero regressions unambiguously. In a separate failing case, open a regression to the passing and failing attempts. With missing slots, explain why a difference cannot be reported. |
| [Arc access](04-analysis.md) · What does the total hide? | C/H3 used less input overall than C/H2 but more on 12 of 24 tasks. Find `adapt-6`, inspect its six attempts and return to the same comparison. |
| [Warehouse](../../universes/evaluations/warehouse.json) · Can I run and review this? | From zero attempts, find the two conditions, run offline under explicit limits, inspect usage, add a judgement and compare results. Reopen the original assessment. |

Use one general design across these cases. No hard-coded findings or per-evaluation pages. Calculate differences from unrounded values. Label estimates, distinguish attempts from fields, and keep an unknown distinct from a zero. State a winner only when the decision rule and comparable evidence support one.

## 4 · Implementation boundaries

Own `src/ui/`, `trials/browser/`, `universes/evaluations/platform.json`, `docs/README.md`, `docs/configure.md`, `docs/briefs/06-direction.md` and `docs/briefs/06-handoff.md`. The verifier owns `docs/briefs/06-verdict.md`.

- Preserve the desk plug-in boundary and existing links, including shared selections, snapshots and browser history. Definitions remain files. Cover the entire desk, including reviews, run history and local run controls.
- Use existing asks and the granted run path. The backend determines membership, totals, comparisons and integrity for both the UI and agents. Load detailed evidence on demand. No new domain primitives. Document a concrete gap before expanding scope.
- Preserve the intent of every existing browser check. Update navigation and locators as the UI changes. Do not retain obsolete controls solely to satisfy selectors. Keep frozen evidence unchanged and use offline runs.

## 5 · Acceptance

1. **Design evidence.** Show the owner's examples and decisions through the agreed notes, both directions and the chosen journey. Map each retained capability to its new path. Explain which concepts a first-time user no longer has to learn.
2. **Cold use.** Give a fresh reader the Energy question and its decision rule, without navigation instructions or expected numbers. They should identify the tie on accuracy, choose the original on cumulative input and open the corresponding evidence on both sides. Then give them a question chosen after design from another evaluation. They should answer it or point to the missing evidence without a new screen. Record the time to a supported answer, terms they had to learn, wrong turns and requests for help. A guided walkthrough cannot establish independent use. If no reader is available, report this check as unknown.
3. **Browser evidence.** Automate the four investigations above with reproducible offline setup. Check values and member IDs against the corresponding asks or run records. Include reload, Back, a stale selection, an interrupted run and unavailable evidence. Save screenshots at 1440, 950 and 390 CSS pixels wide. Demonstrate keyboard operation, visible focus and return to the selected record. No page-wide horizontal scrolling, clipped primary actions or colour-only status.
4. **Regression checks.** Run `npm test` and all six [existing browser trials](../../trials/browser/) from a clean checkout beside arc-object. Add the new repeatable checks to the [platform evaluation](../../universes/evaluations/platform.json). Preserve the original 32 questions. Update the fixed count in `journey.mjs` to check the expanded definition and coverage of the original IDs. Compare the previous integrated pair with the candidate on shared checks, report new checks separately and explain every failure or unknown. Avoid recursive platform runs. Keep human design review separate from automated results.

Use the [shared hand-off and independent verification procedure](README.md#verification). Include exact reproduction commands, the two commits, screenshots, remaining usability problems and the three-surface and primitive checks.
