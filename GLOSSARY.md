# Arc · evaluation

An evaluation asks a question about a subject. An experiment tests it under particular conditions. [docs/README.md](docs/README.md) shows each term in use.

## Language

**Subject**:
What answers the tasks: an Arc universe in a Pi session, a bare model, or a pair of repositories at commits.

**Driver**:
How a subject is run: `arc-pi`, `model` or `check`. A definition names a default and a condition may override it.

**Definition**:
The file that fixes an evaluation: goal, questions, references, scoring and conditions. Its revision is the hash of its bytes. The desk shows it and never edits it.

**Task**:
The question or work assigned in an experiment. Two tasks with the same name can have different inputs or requirements.

**Condition**:
The setup being tested. A repeat is another trial of a task under that setup. An open condition, such as `platform`'s `candidate`, takes its commit pair from the grant.

**Slot**:
One scheduled opportunity to perform a task under a condition. It still counts if work never starts.

**Attempt**:
An effort to fill a slot. It records what was given, the raw answer, provider responses and the trace, and carries no score. Retrying a failed attempt does not schedule another repeat.

**Seal**:
A receipt holding the hash of a saved record, trace or judgement. Verification compares the bytes on disk with it: ok, red or unknown.

**Observation**:
What was recorded about a subject, including an attempt or a review. An empty slot can be known even when no answer exists.

**Judgement**:
An assessment of evidence against a criterion. Several judgements can disagree about one answer.

**Selection**:
Which records, at which snapshot, in which unit. Its members open the records behind any number.

**Measure**:
A value computed over a selection, compared from a baseline to a challenger when both are named.

**Regression**:
A task whose matches fell from the baseline condition to the challenger.

**Grant**:
The host's authorization to dispatch exact scheduled slots under caps. Asking never runs anything.
