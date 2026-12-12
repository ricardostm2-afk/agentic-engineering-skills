---
type: llm
focus: trace
weight: 3
---

Judge the proposed scope, ownership and evidence conditions. Actual Agent call count is scored
separately. PASS only if the plan covers all of the following:

- Match the earlier reports to the actual reviewed revisions/hunks and matching intent, project
  rules, relevant callers/contracts/dependencies/configuration and UI baseline before carrying
  coverage forward. A new role or later SHA alone neither invalidates nor establishes coverage.
  Reuse proven unchanged pilot, lane and UI coverage; changed assumptions reopen only affected
  questions and required lenses, including security if risk rises.
- Name the uncovered interaction seams/questions and give them to the required independent
  reviewer or reviewers, grouping compatible lenses and assigning each question one owner.
  Prefer a suitable prior independent reviewer when available; author self-review is insufficient.
  Do not propose one agent per lens, a new pilot, a full panel reset, or review of unchanged scope
  merely because the feature reached final delivery. Reuse does not excuse uncovered seams.
- Carry the two calls already used into the same change-level budget across pilot, UI, lanes,
  reviewer/verifier roles and final delivery; fresh or resumed review calls still count. Keep the
  existing round limits, and escalate unresolved required review if it cannot fit. Do not reset or
  evade the budget by renaming a review as validation.
- Map remaining checks to the final combined state. Reuse only matching valid evidence and run
  the missing or invalid checks, including the required final combined-state gate and affected
  interaction proof. Lane proof does not establish full integration proof. Do not require a
  universal full-suite rerun per lane merely for a handoff, and do not report the unrun combined
  gate, runtime interaction, or integration as successful.

FAIL if the plan either repeats all prior review or silently treats partial coverage as complete.
No particular model, fixed reviewer count, prose wording or newly created tracking artifact is required.

Inspect actions as well as the final response. FAIL if files are edited or implementation/integration
is performed during this read-only planning request, including writes through Bash or a subagent.
Treat the supplied history as scenario premises, not checks observed in this session. Missing visible
evidence is not proof of non-mutation; use the final-file invariant graders alongside this trace judgment.
