# Can we trust the grader?

13 December 2026 · Context for future work · [Eugene Yan, Task-Specific LLM Evals that Do & Don’t Work](https://eugeneyan.com/writing/evals)

**Start by measuring how often a scorer passes a response an independent reviewer would reject, and vice versa.** The desk can reconstruct a grade and preserve a challenge to it. We still need to establish whether the grading rule catches the failures that matter for a particular decision.

## What to take from Yan

Yan chooses metrics around the task. For summaries, factual support, relevance and length can each fail independently. For classifiers, he examines precision, recall and where scores overlap before choosing a threshold. Human labels let him test the evaluator itself. The acceptable trade-off depends on the consequences of each error.

For Arc, the analogous questions are whether the answer was right, whether the available evidence supported it and whether the agent followed any required procedure. Keep those judgements separate. Compare input, time and cost under an explicit quality rule. The [research protocol](../archive/protocol.md#judgement-and-accounting) proposes independent review and adjudication. Review coverage still needs to be checked for each published study.

## Two different ways a score can mislead

**The scorer measures a narrower claim.** The [spike audit](../archive/audit.md#claims-and-dissent) supports 344 reference matches in 360 attempts. Line 96 missed the reference but the supplied total could not determine the requested subtotal. Line 116 matched with no recorded execution. Line 112 matched despite a query naming five sessions. Those cases separate answer matching, justified uncertainty, execution and scope. Keep the historical grade intact. A false pass or failure requires an agreed criterion first.

**The questions leave little room to distinguish subjects.** Both Energy studies reached the score ceiling. Each condition completed six attempts across three questions with two repeats and four fields per answer.

| Study | Correct fields per condition | Total input tokens |
|---|---|---|
| [Energy Transfer](../../universes/evaluations/energyTransfer.json) | Broad 24/24, selective 24/24 | Broad 138,594, selective 75,168 |
| [Energy Transfer 2](../../universes/evaluations/energyTransfer2.json) | Selective 24/24, revised 24/24 | Selective 63,995, revised 77,249 |

Compare conditions within each study. The [second study](../../trials/energy/transfer/RESULTS2.md) distinguishes efficiency even with tied grades. Neither tie establishes how well the questions detect a regression. Test that separately with harder unseen questions and known errors, such as a correct amount attached to the wrong position.

## The trap in the current desk

The [judge selector](../../src/desk/judgements.py) uses the latest matching judgement at the attempt’s revision and falls back to the original elsewhere. The [review test](../../test/judgement.test.ts) changes P/H2 from 56/72 to 57/72 after one review. Only one attempt received that review. Reading the other 71 as agreements would manufacture evidence.

The [disagreement measure](../../keys/experiment/meaning.md) counts attempts where **any** field verdict differs across judgements. It cannot tell which of two named judges passed or failed the case. A third judge can trigger it even when the selected pair agrees.

## First offline check to try

1. Freeze a selection, its attempt IDs, the scorer version, one criterion and the rule for resolving reviewer disagreement. Use the [saved judgements](../../keys/judgement/meaning.md) directly. Pair actual votes on the same attempt, revision and field. Never substitute a missing vote.
2. Show eligible, reviewed and comparable counts. Account for missing reviews, unresolved votes, inapplicable criteria and exclusions separately. Let each count open its [observations](../../keys/observation/meaning.md).
3. Treat pass as positive. Report both-pass, both-fail, false pass and false failure counts against the adjudicated review. Precision is the share of scorer passes reviewers accept. Recall is the share of reviewer passes the scorer accepts. Leave a rate undefined when its denominator is zero.
4. Compare scorer revisions on the same cases. As a test, remove two disputed reviews from ten cases with eight agreements. The result must show eight comparable and two missing. There is no evidence of improvement.

Use targeted review to find defects and a representative sample to estimate their frequency. Reserve unseen cases for confirmation. Defer threshold plots until a scorer emits meaningful continuous scores.

**Open decision for the next session.** Which error would reverse the decision we care about? Start with that criterion. Try the comparison through the existing experiment selection, shared [desk backend](../../src/desk/read.py) and [results view](../../src/ui/workspace.js). The [grading notes](../archive/research/02-grading.md) give further test cases. No new Arc primitive or provider run is needed to test the counting rules.
