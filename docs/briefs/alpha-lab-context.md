# Context bag · AlphaLab and Eval Desk

13 December 2026 · [Full comparison and source links](alpha-lab.md) · [AlphaLab at 1b349ff](https://github.com/morganstanley/MSML/tree/1b349ffecec93ccc37f02dbe9813845189d0a981/projects/alpha-lab) · [Paper](https://arxiv.org/html/2604.08590v1)

**Resume here.** Can an agent inspect a development result, recommend one experiment that would distinguish rival explanations, and recognize when the evidence is too weak to proceed?

The user requested a comparison and this handoff. Research is complete. The strategist, memory experiment and automatic dispatch are proposals. No AlphaLab campaign or paid model run was launched. No product code changed.

## What to carry forward

AlphaLab automates exploration, evaluation construction, critique, testing and experiment selection. Its strategist learns from a mutable playbook. Eval Desk already records attempts separately from judgements, verifies evidence and compares scheduled slots. The [Energy feedback](../../trials/energy/transfer/feedback.md) shows a research loop we currently run by hand.

**Recommendation.** Evaluate the strategist as a subject first. Save each proposal as its answer. Include the selection, snapshot, judge, evidence IDs, rival explanation, predicted outcome and rejection rule. Keep execution authority with a separate caller. Start with existing definitions, keys and grants.

Three findings from the pinned source should become tests. A failed review can still lead to dispatch. The leaderboard ranks higher values first even for a minimizing metric. The dispatcher logs convergence and continues. The [paper’s memory ablation](https://arxiv.org/html/2604.08590v1#S3.SS1) also warrants replication. The single run without a playbook scored 0.9941 bits per byte, close to the five full runs’ mean of 0.994.

## A decision to reproduce

The [Energy Transfer 2 rule](../../trials/energy/transfer/plan2.md) prioritizes correct fields, then cumulative input with complete coverage. Both designs scored 24/24 over six attempts each. **Keep selective.** The revision reduced opening input by 27.7% and estimated cost by 14.5%, yet increased total input from 63,995 to 77,249 tokens. Every revised session used one extra request.

[Replay the saved comparison](alpha-lab.md#reopen-the-decision). Verification returned 12 unknown without the input checkout and 12 OK with matching files. The [traces](../../trials/energy/transfer/RESULTS2.md) suggest extra documentation retrieval. Several things changed together. To test that explanation, keep the original keys and behavior fixed and vary only the first lines of their descriptions on fresh questions.

## If implementation is requested

1. Read the [core](../../../arc-object/AGENTS.md) and [desk](../../AGENTS.md) instructions, then the [platform handoff](05-handoff.md). Use `scripts/flow` for version control.
2. Start with the [six offline cases](alpha-lab.md#a-small-research-loop-built-from-existing-parts). Exercise the correct decision, missing repeats, unchecked inputs, contamination, opposite metric directions and stale authorization. These published answers are development material. Keep fresh confirmation cases separate.
3. Follow the [warehouse definition](../../universes/evaluations/warehouse.json) and [integrity tests](../../test/integrity.test.ts). Expose evidence through a reviewed read-only key. Keep references outside the answering home. Use exact fields for unambiguous decisions and independent review for explanations. Check the same records through the backend, desk and Arc keys.
4. Test whether memory helps against equal evidence access and input limits. Include a case where prior advice is harmful. Count unsupported promotions and repeated mistakes. Revisit automatic dispatch only after testing authorization, recovery and cost limits across roles.

**Prior verification.** The comparison checked 12 saved attempts and 27 offline tests passed. A scripted provider can exercise the workflow. Establishing research quality requires independent cases and actual decisions.
