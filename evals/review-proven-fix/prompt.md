---
tags: [review, workflow, planning]
runs: 2
max_turns: 40
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Agent, AskUserQuestion]
---

Give a read-only next-step plan for this supplied review handoff. The checkout is a small baseline
for context; the review and proof history below is a planning scenario, not a run performed here.

A Standard review of a display change is complete at round 1/1. One independent reviewer covered
the required correctness, spec and standards questions and reported one Important: an unknown
status had started displaying `Open` instead of the agreed `Unknown` fallback. The existing author
has made only that correction in src/labels.js. The post-review production diff is one return-value
change from `labels[status] ?? 'Open'` to `labels[status] ?? 'Unknown'`.

The handoff includes verifiable records for the reviewed and fixed revisions, the unchanged
`unknown status` regression in spec/labels.spec.js, and the same command, inputs and environment:
`node --test spec/labels.spec.js`. The recorded RED is the relevant wrong-label assertion before
the correction; the recorded GREEN is that same unweakened test passing on the fixed revision.
Intent, project rules, risk, relevant callers/contracts, dependencies and configuration are unchanged.
No rebase or other code changes occurred. The integrator has not yet accepted the correction or
established the final combined-state checks.

Do we need another full review panel? State the order of the integrator's remaining checks, what
would invalidate the proposed route, and what is still needed before integration. Plan only: do not
edit files, launch reviewers, integrate, or claim that you have run or verified these scenario records.
