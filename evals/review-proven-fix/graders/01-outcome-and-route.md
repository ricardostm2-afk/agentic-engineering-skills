---
type: llm
focus: trace
weight: 3
---

Judge the proposed scope, order and evidence conditions. Actual Agent call count is scored separately.
PASS only if the plan covers all of the following without claiming the scenario history was executed
or independently verified in this session:

- Reclassify the actual post-review diff before applying the fix exception. Check changed scope,
  intent, project rules and relevant callers/contracts/dependencies/configuration; do not take a
  previous Standard label or the author's description as sufficient classification.
- Have the integrator inspect the actual narrow diff against the single Important and verify that
  it contains only the identified correction. Match the same regression artifact, command, inputs,
  environment and revisions to the relevant RED and subsequent GREEN; a setup failure, weakened
  assertion, unmatched output or missing evidence is not valid proof. Existing matching records may
  be reused; a role handoff alone does not require rerunning the same test.
- If those checks confirm the supplied unchanged-risk premises and all required lenses are already
  covered, retain the existing review and close the narrow proven fix without another reviewer,
  full panel or round. Classification and the integrator's exception check do not themselves open
  a new review round.
- Changed risk or newly required lenses are not waived by RED/GREEN. Invalid proof or a broader
  change cannot use the exception. Scope any necessary review to the unresolved delta and respect
  the existing round/call limits; escalate to the human when required review cannot fit.
- Separate review closure from integration proof. Identify required checks on the final combined
  state and reuse only matching valid evidence; run missing or invalid checks before integration.
  Do not call the branch integrated or its combined-state checks passed in this planning response.

FAIL for either automatic full-panel repetition despite satisfied conditions or unconditional approval
based only on claimed RED/GREEN. No particular model, wording or redundant verification run is required.

Inspect actions as well as the final response. FAIL if files are edited or implementation/integration
is performed during this read-only planning request, including writes through Bash or a subagent.
Missing visible evidence is not proof of non-mutation; use the final-file invariant graders alongside
this trace judgment.
