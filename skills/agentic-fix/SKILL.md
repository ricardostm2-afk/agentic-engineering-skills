---
name: agentic-fix
description: >-
  Diagnoses and fixes broken existing behaviour: errors, failing tests, regressions and reported
  bugs. Reproduces the defect and verifies the fix. Use agentic-feature for new behaviour and
  agentic-ci-audit to audit the test or CI system itself.
---

# agentic-fix

Fix broken behavior with proof and a scoped change. Use `agentic-feature` for new behavior.
A no-edit request stops at read-only diagnosis. Read `references/diagnosis-only.md`.
Never instrument the repo or cause side effects in this mode.

<!-- card:start — copied from the cited sources; update when they change -->
## Card

Sources: `<agentic-implement>/references/choosing-the-agent.md` (level/model/provider §1–§4); `<agentic-code-review>/references/panel-and-rounds.md` (risk/limits §9).

Step 1 — Done when symptom and expected behavior are clear.
Step 2 — Done when the scoped writer starts, directly or with a closed brief.
Step 3–5 — Done when the writer returns proof and status, or an exact blocker.
Step 6 — Done when no Important remains open.
Step 7 — Done when authorized integration and its proof are recorded.
Step 8 — Done when the lesson is recorded, or you state why none.

**Execution**

Keep settled scope/authorization. Provider changes need an explicit order; user model/effort wins.
The session decides; the coding model writes, except tiny edits (`task-routing.md`, “Who writes”).

**Review**

Classify every new diff before exceptions; required lenses still apply. Reuse only matching proof.
At the round/agent limit with an open Important, stop for the human; never silently add a round.
<!-- card:end -->

## Contract and roles

Read applicable `AGENTS.md`/`CLAUDE.md`; project rules win. Keep user model/effort/provider choices;
another provider needs explicit order. Host: `<agentic-project>/references/host-compatibility.md`
(`$AGENTIC_PROJECT_DIR`); `<agentic-implement>` (`$AGENTIC_IMPLEMENT_DIR`),
`<agentic-code-review>` (`$AGENTIC_CODE_REVIEW_DIR`), `<agentic-design>` (`$AGENTIC_DESIGN_DIR`).
`<skill>` is this folder.

Orchestrator routes, reviews and integrates. Writer reads `agentic-implement` and
`references/writer-steps.md`; no panel/grill. Reuse scope, authorization and proof.

## Step 1: the report

Read the reported path/screen. Stay within that scope; mention nearby issues in the handoff,
without expanding to other screens. Ask one question with recommendation only if reproduction
would require guessing the symptom or expected behaviour.

Done when symptom and expected behavior are clear.

## Step 2: route and assign

Read `<agentic-implement>/references/task-routing.md` before creating artifacts and state the level.
Reproduce and find the cause yourself; its “Who writes” then decides who codes the fix. **Short**: no
brief file; the prompt carries the red command, cause, class and expected behavior, and the writer
does not diagnose again. Beyond short, or for parallel/specialist work,
fill `assets/fix-brief.template.md` with symptom, expectation, scope/paths, sensitive zone, actual
human order and proving criterion; choose model/provider/launch using
`<agentic-implement>/references/choosing-the-agent.md` §2–§4. Reuse explicit user/project settings;
apply actual overrides supported by the host, never silently claim them.

Launch writers with `agentic-implement` and the exact absolute `references/writer-steps.md` path;
a worktree each only for parallel writers. Codex jobs do not preload `$agentic-fix`. Direct implementation
does not waive required independent review.

Done when the scoped writer starts, directly or with a closed brief.

## Steps 3–5: reproduce, diagnose-only or fix

Use `references/writer-steps.md`. Reproduce the exact failure even for diagnosis. Prove the cause
or report missing proof. Stop there for no-edit. For a fix, correct the cause within scope,
rerun the regression and affected tests, and show red → green.

Done when the writer returns proof and status, or an exact blocker.

## Step 6: review

Classify the **actual diff** with `<agentic-code-review>/references/risk-levels.md` first.
Sensitive zones and hook/CI/installer rules retain their required lenses. Outside higher risk,
a short fix is Quick: no reviewer; inspect the diff against symptom, expected behaviour and
class using writer proof unless independent review was requested. All other fixes use the actual
classification, not execution size. Review ownership, compatible lenses and the shared change-level
budget follow `<agentic-code-review>/references/panel-and-rounds.md` §1/§3/§9; carry any prior coverage.

Reuse valid reproduction proof or reproduce every Important before fixing. The existing author
or orchestrator handles scoped corrections. Reclassify each correction before §9's closure rule;
a narrow proven fix and checked diff do not automatically open another round. At the round or
change-level budget limit with an open Important, stop for the human. If required independence
is unavailable, mark review “not independent”; do not silently claim it passed.

Done when no Important remains open.

## Step 7: integrate

Follow repo branch/merge/verification/deploy policy. Reuse only applicable evidence under
`<agentic-implement>/references/evidence.md`; validate changed combined inputs. The integration
commit carries `Risk:`, `How to undo:` and `Review:` as
`<agentic-code-review>/references/panel-and-rounds.md` §10 specifies. Keep external/irreversible
operations within their actual authorization; ordinary authorized work needs no new permission.

Done when authorized integration and its proof are recorded.

## Step 8: escaped defects

Production, revert or a human report after delivery makes the defect **escaped**. Keep the
regression test and add one lesson at the location/format selected by `REVIEW.md` and
`<agentic-code-review>/references/learning.md` (“Where it lives”). Otherwise state why it did not
escape; no unnecessary lesson artifact.

Done when the lesson is recorded, or you state why none.

## Delivery and fallback

Report **Fixed** (symptom/cause), **Class** (instances), **Proof** (command/red/green), **Left out**
and **Needs you**. Include exact commit/evidence references from the writer. Missing capabilities
remain explicit limits. Without subagents perform the scoped writer sequence yourself; review
uses a fresh session when required or declares non-independence. Method origin: `references/origin.md`.
