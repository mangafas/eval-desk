# Saved evaluation attempt

[Attempt](../src/evaluation/attempt.ts) describes one dispatch. Its identity is the
evaluation arc, the SHA-256 revision of the exact definition bytes (hex), and the
scheduled id. The slot names the question, condition and one-based repeat.
A scheduled slot without a dispatch has no attempt.

A condition selects a driver, defaulting to the definition's driver and then
`arc-pi`. The definition's existing `subject` still names the data domain.
The attempt's `subject` records the resolved driver and configuration.
For `arc-pi` that includes the universe name, handle form and initial hold list.
For `model` it includes only optional inline text. For `check` it includes the
`deskCommit` and `coreCommit` of the pair, the timeout and the requirements;
`given.command` and `given.requires` hold the reviewed command. `sources` maps each supplied
source name to its SHA-256 hex digest over the bytes used.

`given.prompt` is the complete task text. `given.opening` captures the first
request's visible messages in order, or an empty array before a request.
Record initial holds for Pi and any inline text for a bare model.
`answer.raw` preserves final text verbatim, or null if absent. Include
`answer.parsed` only on successful JSON parsing, including a JSON null.

Keep each provider response's usage unchanged, in order, in `responses`.
`requests` counts the provider requests the hooks observed, failed and retried
ones included, so a request without a response stays visible. Older attempts
have no `requests`, and their usage derived from `responses` alone. An attempt
that records `requests: 0` and no responses (a `check` attempt) derives zero
usage, not unknown. Derive input by
summing input, cacheRead and cacheWrite across responses. Sum cost.total
in USD. Missing measurements remain unknown. The trace records visible
requests, actions and payload projections. A null trace requires a
`traceMissing` reason.

`started` is a UTC ISO timestamp. Elapsed milliseconds are null when the
end time is unknown. State describes execution. An interrupted dispatch
requires an explicit resume or abandonment event. Keep that decision in the
operation history. Record error text when available, otherwise null.

Persist the attempt before grading. The scorer reads the saved answer and
writes a separate record for the same identity with its scorer revision.
A missing grade leaves points unknown and never authorizes another dispatch.

A `check` attempt also records `exitCode` (null when it timed out or never
ran) and the last 50 lines of the command's `output`. Its answer is
`{passed}`.

## Seals

Every attempt is sealed when it is written ([verify.ts](../src/evaluation/verify.ts)).
Its attempt arc, `attempt.<evaluation>.<id>`, gives the record without its
trace with `{}` and the trace with `{view:"trace"}`. Two receipts, linked
`about` that arc, hold the SHA-256 of each: the record seal and the trace seal.
A judgement is sealed the same way when it is saved.

`evaluationRun {view:"verify"}` recomputes everything from the bytes on disk
and never trusts a stored total. Each attempt is `ok`, `red` or `unknown`,
with reasons:

- **red:** the record, trace or a judgement differs from its seal; a cached
  summary differs from the usage derived from `responses`; a snapshot input
  changed; or a reference value appears in the prompt, opening context or
  inline material (contaminated, excluded from measures by default).
- **unknown:** a missing record or trace, no seal receipt, provider requests
  without a response, a missing scorer source, or snapshot inputs without a
  `snapshotRoot`.

Unknown is never ok and never a zero. Frozen published attempts and their
seal receipts are tracked in `evidence/`. The desk marks each attempt in the
grid and in the inspector, `Evidence ok` included.
