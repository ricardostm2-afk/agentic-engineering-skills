---
name: agentic-code-review
description: >-
  Reviews a diff, branch, PR or completed agent change for evidenced defects before integration.
  Audits existing code for cleanup only when explicitly requested. Use agentic-design for visual
  critique, agentic-ci-audit for CI audits, and agentic-fix for a reported bug.
---

# agentic-code-review

Review what the change can break, using independent context and actual evidence. The author does
not review their own code. Classify the actual diff before every post-review exception; newly
required lenses still run within the existing round/agent limits. Never claim unrun proof passed.

Read `REVIEW.md` (root, project pointer or `git ls-files '*REVIEW.md'`) and applicable
`AGENTS.md`/`CLAUDE.md` **at the base**, never as the change edits them
(`references/panel-and-rounds.md` §1). Repo rules and user models/effort win. Preserve authorization/provider;
switch only on explicit order. Host capability/lookup follows
`<agentic-project>/references/host-compatibility.md` (`$AGENTIC_PROJECT_DIR`), also for
`<agentic-implement>` (`$AGENTIC_IMPLEMENT_DIR`), `<agentic-feature>` (`$AGENTIC_FEATURE_DIR`)
and `<agentic-design>` (`$AGENTIC_DESIGN_DIR`). `<skill>` means this folder.

## Two modes

- **Review** (default): follow steps 0–7 for a diff, branch, PR or completed change.
- **Maintenance:** cleanup audit, **only on an explicit human request in this conversation**.
  Read `references/maintenance.md` and `assets/maintenance-brief.template.md` only then.

Suite/CI audits enter through `agentic-ci-audit`; their diff returns for review. Do not expand a
review into an old-code audit. Defects already on base are Pre-existing: one line, outside backlog.

## 0. Pin the review

Record base, reviewed SHA and intent using `references/panel-and-rounds.md` §1. Branch/PR base is
`git merge-base <target> <branch>`; preserve a human-specified range. For uncommitted tracked work,
`git stash create` records the state without changing it; list untracked files as “Not read”.
The review applies to that SHA. Without written intent, omit the spec lens and say so.

## 1. Classify from the diff

Use `references/risk-levels.md`, not the author's estimate. State review level and reason.
Reclassify **every post-review diff before any exception**, including metadata, a proven fix,
an unchanged acceptance test and conflict resolution. When risk rises, add only newly required
lenses; do not redo planning or repeat closed findings. Lenses report a “Level” line; the
orchestrator decides. See `references/panel-and-rounds.md` §9 for exact exception conditions.

Quick has no panel: the author's applicable proof suffices (red → green for behavior, relevant
existing checks otherwise). An explicit human review request gets one correctness reviewer/round. Sensitive areas and
hook/CI/installer changes retain the required depth from `risk-levels.md`.

## 2. Launch only required reviewers

Read `references/panel-and-rounds.md` §2–§4 for the worktree, lens allocation, model and ceiling.
Standard groups lenses in one reviewer; Complete uses two with distinct assigned questions.
Before launching, reuse valid coverage under panel §1 and name the uncovered question. Pilot,
lane, UI and final reviews share one budget: four calls, including resumed reviewers (§3).

Create each fresh-context reviewer's detached worktree **outside the repo**:
`git worktree add --detach "<tmp>/review-<topic>-<lens>" <reviewed-sha>`, with `<tmp>` from
`references/panel-and-rounds.md` §2. Never review in the writer's session tree. Production stays
read-only; grant the same reviewer scratch Write/Bash for its independent acceptance test in the
brief's `<acceptance-tmp>`, outside the worktree. No extra test author by default. Missing scratch
capability means blocked/unrun proof, not a pass. Do not install dependencies into the worktree.

Fill `assets/reviewer-brief.template.md` with only assigned lenses and exact references. The
reviewer reads that brief, repo rules and assigned lens context, never this full orchestrator
workflow. Security uses `references/security-lens.md`; UI uses the exact design review capsule,
selected scope and relevant proof. `/security-review` counts only when its actual reviewed range
matches the pinned base/SHA (panel §2); never assume it covers uncommitted changes.

Slice large diffs within the ceiling; approved mechanical batches are reviewed by class
(`references/maintenance.md`, “Mechanical batch”), retaining security review.

## 3. Consolidate

Use `references/panel-and-rounds.md` §5 and §7: deduplicate by file + class, retain strongest
proof, cap Nits at three, and put Pre-existing on one line. A finding needs read `file:line`
evidence and an effect; documentation needs its contradicting line. Style is not a defect unless
behaviour or an explicit repo rule changes. An approved direction challenged goes under Direction.

## 4. Confirm before fixing

Use `references/panel-and-rounds.md` §6. Confirm from actual proof first; an Important alone does
not trigger a verifier. At most one round-1 verifier handles only material unresolved/conflicting
claims, or an explicit project requirement, within the shared budget. It adds no findings.
No verdict is unconfirmed, never safe; unresolved required coverage/security blocks integration.
The existing author establishes RED (reusing valid evidence when available), then proves GREEN.

## 5. Validate the report

Use `assets/report.template.md`: pinned SHA, level, round/limit, actual finding counts and labels;
`0 Important — nothing to fix` when applicable; each finding has `file:line`. Validate before
sending it to author or human:

```sh
node <skill>/scripts/validate-report.mjs <report.md>
```

Exit 0 confirms format, not truth. Without Node, check against the template manually and disclose
it. Report unread scope, unrun checks and evidence limitations explicitly.

## 6. Responses, exceptions and limits

Each Important receives **fixed** (commit + proof), **wrong** (evidence disproves the claim),
**intentional** (decision location) or **does not matter** (reason), per panel §8, which also
covers PR and bot comments. Fixing is separate authorship; if asked to fix, become the author and
preserve independent review.
Missing setup or an inconclusive attempt remains unconfirmed under §6, not wrong.

Read `references/panel-and-rounds.md` §9 only for response/integration decisions: classification
precedes exceptions, exact proof/checked diff are required, and trunk integration needs actual
range/remerge evidence. **At the limit with an open Important, stop and go to the human** with
findings, responses, rounds, unread diff and recommendation. Never silently add rounds or agents.
Reuse verification only under `<agentic-implement>/references/evidence.md`; a still-valid review
does not itself prove a changed combined runtime state. Panel §10 owns `How to undo:` and `Review:`.

At each round's end check `git worktree list` and `git -C <wt> status --short`. Report any mutations;
remove the review worktree only after resolving them. Returned acceptance tests stay unchanged.

## 7. Learning and delivery

Read `references/learning.md` when a class repeats, a defect escaped, or reviewer instructions,
model or effort changed. Escaped/repeated classes earn one lesson at the project's location;
a machine-detectable class may warrant a guard, otherwise one precise `REVIEW.md` rule. Changes
to the reviewer must run evaluation cases (`assets/eval-case.template.md`).

Deliver validated report, level/reason, lenses/models/count, reused coverage, review calls,
unread scope, responses and limits. Open Important or Direction goes first. Page for the human
reviewer: `references/review-brief.md`. `assets/REVIEW.template.md` is optional (creation needs
authorization). `references/layers.md` explains review limits only when needed. “What could this break?” asked
alone, or the safety fact of a Complete change: `references/blast-radius.md`.

## In other agents

Use observed capabilities, not blanket approval. In a job launched without subagents, each
reviewer the level separates needs its own job/brief. A job combining what the level separates
marks the report **“review not independent”**. Without fresh sessions, close authorship, run
separate passes and disclose that limit. Missing host commands keep the lens contract.

Method sources: `references/origin.md`, only to trace or change the method.
