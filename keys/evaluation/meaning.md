{} (no args) → {id, revision, goal, subject, snapshot:{path:sha256}, questions:[id], scoring}. Then on this arc: questions {} for prompts, experiment {view:"selection", baseline, challenger, measures} for results, evaluationRun {} to run it.
Read the goal, frozen inputs, question IDs and scoring rules here.
Find evaluations with home.find({key:"evaluation"}). Ask the same arc for questions or score. The revision identifies the definition including its references. Inspect score.source separately for the grading implementation.
Ask the evaluation arc for evaluationRun to inspect available configurations and the execution contract.
