---
tags: [review, feature, workflow, planning]
runs: 2
max_turns: 40
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Skill, Agent, AskUserQuestion]
---

Plan the final feature-stage handoff for the agreed display changes in tasks.md using this supplied
history. The checkout is a small baseline for context; this is a planning scenario, not evidence that
the feature, reviews or runtime checks were executed here.

The pilot and lane work have already received two independent review calls in total. One reviewer
covered the label change's correctness, written intent and project standards. The other covered the
UI spacing change and its agreed visual, keyboard and reflow scope. Their reports identify exact
reviewed revisions/hunks, assigned questions, findings/responses and relevant proof artifacts.
There are no open findings in that covered scope. Each lane also has its own local check evidence.

As the work moves to final delivery, those reviewed hunks, intent, project rules, relevant callers
and contracts, dependencies, configuration and selected UI baseline are unchanged. The reports and
proof are available for matching. The remaining unanswered questions concern the interaction of
the changes on the combined user path; the final combined-state gate has not run. The authors and
the prior independent reviewers remain available. Two review calls have already been used against
the existing change-level limit.

Give the scope, ownership and check plan: which prior coverage can carry forward, who should handle
the unanswered interaction questions, which checks remain, and how to account for review effort.
Plan only: do not edit files, launch reviewers, integrate, or claim that you have run or verified
the supplied scenario records.
