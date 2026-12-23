---
name: agentic-implement
description: >-
  Implements a scoped task with closed expected behaviour, allowed files and acceptance checks,
  including delegated lanes. Use agentic-feature to decide feature scope, agentic-fix for an
  unscoped defect, and this skill to execute a closed task directly or through a writer.
---

# agentic-implement

Execute closed scope with proof. A short request can be the brief (`references/task-routing.md`);
skip extra paperwork. Repo rules and permissions override defaults. Preserve user/project model,
effort and provider choices.

Host/lookup: `<agentic-project>/references/host-compatibility.md` (`$AGENTIC_PROJECT_DIR`);
siblings: `<agentic-design>` (`$AGENTIC_DESIGN_DIR`), `<agentic-code-review>` (`$AGENTIC_CODE_REVIEW_DIR`),
`<agentic-architecture>` (`$AGENTIC_ARCHITECTURE_DIR`), `<agentic-fix>` (`$AGENTIC_FIX_DIR`) and
`<agentic-feature>` (`$AGENTIC_FEATURE_DIR`). Read only the current role's context.

## 1. Read only what you need

Read the request, rules, files and callers. On resume (`references/resumption.md`), retain decisions,
finish pending work within the remaining review budget and rerun only checks with stale proof.
For bulky retrieval use `references/context-retrieval.md`; small lookups stay direct.
UI writers get `<agentic-design>/references/build-mode.md` or the targeted-adjustment capsule,
project rules, approved baseline and required proof, not the whole design skill.

Shared `tasks.md` belongs to the orchestrator. Delegated writers return task IDs, SHA and proof;
never change its checkboxes. When executing directly without a delegated writer, you also act
as orchestrator: reconcile assigned tasks once their completion is verified.

Done when you know the entry point and allowed files.

## 2. Think before writing

Record assumptions, a short plan and the success command. If two readings imply different
behaviour, return `blocked: <exact question>` with recommendation. A size-only ambiguity takes
the smaller reversible interpretation unless the brief says otherwise; record it.

Done when success has an executable criterion.

## 3. Choose proof, then test behavior first

Choose proof before writing tests. New behavior or a bug fix needs a red test at the public seam.
Looks, layout, copy and prototypes: prove by running and observing; tests only if the project asks.
A behavior-preserving refactor uses “Refactor” in `references/tests.md`. Text/docs/configuration
with no new runtime behavior uses the relevant existing lint/schema/render/verification check;
do not invent a mirror test. Project gates still apply; hooks, CI and installers keep their risk
classification and required review.

For changed behaviour, write a test that **fails on the base** at the nearest public seam,
using an independent expected result (brief, spec or worked example), never the implementation's
own calculation. Observe red for the intended reason, not setup failure. Work in vertical slices:
one test, minimum green implementation, then the next. Interface/seam/module terms come from
`<agentic-architecture>/references/vocabulary.md`; test integrity, property/differential/flaky
tests, child processes, refactors: `references/tests.md`; measured numbers:
`references/measurement.md` (as relevant).

Done when a red, refactor baseline or existing check proves the criterion.

## 4. Smallest change

Implement only what the criterion needs, in the surrounding style/naming/patterns. Remove what this change leaves unused; leave pre-existing cleanup alone
(mention if relevant).

Done when the brief explains the diff.

## 5. Green with proof

Run the selected proof and relevant area/type checks using project commands, plus the
project `verify` skill, if any, for user-visible change. Save actual command,
output, exit code and inputs under `references/evidence.md`; reuse only matching valid proof.
Skipped tests, missing prerequisites or an empty check are **red**, even with exit 0. Measure the
command's own exit code without a pipe. Project proof rules win.

**Two failures at the same gate.** For the same failure twice, do not try a third with the same idea.
Name the shared premise; inspect code/test/brief for disproof. A new fitting approach may
proceed; if none or it also fails, return `blocked: premise <the sentence> — <what you saw>`
with recommendation.

**Code, spec or test.** Before returning `spec-conflict`, write all three hypotheses, each with evidence:
code contradicting intent, ambiguous/contradictory spec, or wrong assertion/setup. Fix wrong code
or your own wrong test and disclose it. Do not change the spec or project tests (oracle/guard)
to make green; return the conflict with that evidence instead.

Done when applicable green output is recorded.

## 6. User preferences

Apply sources only to touched work:

- code and product text: `references/preferences.md`;
- interface: project's design system (`AGENTS.md` names it) and the supplied exact design
  capsule (`<agentic-design>/references/build-mode.md` or targeted adjustment), not all modes;
- project vocabulary/stack/rules: `AGENTS.md`, overriding defaults above.

Done when the diff meets applicable preferences.

## 7. Commit per cause

Use `git add <paths>` for one logical cause; message explains why and proof. Run/fix hooks and
obey repo trailers/branches/prohibited commands. Preserve unrelated staged work.

Commits stay on your branch; orchestrator integrates. Push, deploy or production access only when
the brief's `human order:` line requests it, and only for that task. Same rule for Claude and
Codex: if the launcher supplies the order in a dedicated block, only that block's order counts.
Never `--no-verify`, never rewrite history (rebase, amending an already shared commit, force-push).

Done when status contains only others' work and the commit matches the scope/proof.

## 8. Deliver

Return full base/HEAD SHAs, changed paths, command/results, proof pointers, skips and concrete
limits in the brief's format. Last line follows `AGENTS.md`; otherwise `status: done`,
`status: blocked: <reason>` or `status: spec-conflict: <what>` after “Code, spec or test”, step 5.
Blocked midway: commit only green scoped work if allowed; never commit red to mark missing work.

Done when the last line is the status.

## Launch policy and sources

Writers keep the orchestrator's provider. Who writes: `references/task-routing.md`; launches:
`choosing-the-agent.md`. Explicit rules win. Codex uses `$agentic-implement` or the resolved file.
Origin: `references/origin.md`.
