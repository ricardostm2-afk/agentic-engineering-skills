---
name: agentic-feature
description: >-
  Plans and delivers new or changed functionality in an existing project, including screens,
  specs and backlog items. Use agentic-fix for broken existing behaviour, agentic-implement
  for a closed implementation brief, and agentic-project for project setup.
---

# agentic-feature

Deliver the requested feature with proportionate planning and proof. Carry settled decisions,
valid evidence, scope and authorization forward across roles and sessions.

<!-- card:start — copied from the cited sources; update when they change -->
## Card

Sources: `<agentic-implement>/references/choosing-the-agent.md` (level/model/provider §1–§4); `<agentic-code-review>/references/panel-and-rounds.md` (risk/limits §9).

Step 0 — Done when route and matched criterion are stated.
Step 1 — Done when Reading holds `path:line` facts, the approach and 0–3 suggestions.
Step 2 — Done when every material question has an answer and origin, or none is open.
Step 3 — Done when no UI, or the mode is named with its choice and proof status.
Step 4 — Done when spec, plan and tasks exist and the track's gate or notice is met.
Step 5 — Done when implementation is combined and the integration gate is green on that state.
Step 6 — Done when every Important has a response and required proof is valid.
Step 7 — Done when authorized integration and final handoff are complete.

**Execution**

Keep settled scope/authorization. Provider changes need an explicit order; user model/effort wins.
The session decides; the coding model writes, except tiny edits (`task-routing.md`, “Who writes”).

**Review**

Classify every new diff before exceptions; required lenses still apply. Reuse only matching proof.
At the round/agent limit with an open Important, stop for the human; never silently add a round.
<!-- card:end -->

## Contract

Repo rules, constitution, ADRs and commands override defaults. Read only the current step's
references; writers load `agentic-implement` and exact role capsules, not this workflow.
Host/sibling lookup: `<agentic-project>/references/host-compatibility.md` (`$AGENTIC_PROJECT_DIR`),
including `<agentic-implement>` (`$AGENTIC_IMPLEMENT_DIR`), `<agentic-code-review>`
(`$AGENTIC_CODE_REVIEW_DIR`), `<agentic-design>` (`$AGENTIC_DESIGN_DIR`) and
`<agentic-architecture>` (`$AGENTIC_ARCHITECTURE_DIR`). `<skill>` is this folder.

Start now; resume existing work. Without scope, recommend the first unblocked backlog item.
Ask only material unresolved decisions/authorization, naming step/blocker. Preserve prior approval;
external/irreversible actions retain applicable authorization. Model/provider policy lives at source.

## Step 0: triage before Reading

Use request, rules and a brief look at the code/test seam **before Reading, external research,
grill or Spec Kit**. First matching rule wins:

- **Fix:** existing wrong behaviour → `agentic-fix`.
- **Too big:** vague destination, independent product decisions, over ~20 tasks/3 lanes or a
  session → split into vertical slices (`references/too-big.md`).
- **Complete:** schema/data migration; permissions/auth/session/isolation; money; new personal
  data/sharing; external integration; irreversible action; public contract; `risk: high` area;
  over ~1 week. Full spec, security review and step 4 gate.
  For new access rules, prove valid access and denial for missing and out-of-scope identities.
- **Short route (Standard):** no Complete criterion and all **short** criteria in
  `<agentic-implement>/references/task-routing.md` hold → immediately use the route below.
- **Standard:** focused reading, triggered research, light spec and execution notice.

Data/money/permission uncertainty raises the track; otherwise prefer lighter. Existing access
rules alone are not a new permission choice. Re-triage when scope changes; a same-area
`type: escaped` lesson in the last 30 days raises one track, at most Complete
(`<agentic-code-review>/references/learning.md`).

Done when route and matched criterion are stated.

### Short route: scope → implement → proof

Keep one note: behaviour, paths, seam, proving command and risk. No separate Reading, grill,
spec, lane brief or suggestion quota. Planning-only work ends here; otherwise
implement, with “Who writes” in `task-routing.md` deciding who codes.
Settled UI → `<agentic-design>/references/targeted-adjustment.md`, without variants.

Research only a current fact, material unknown local evidence cannot settle, or explicit request
(`references/current-research.md`). Inspect/classify the actual diff with
`<agentic-code-review>/references/risk-levels.md`; short work never waives required sensitive-zone
lenses or hook/CI/installer rules. Record proof under `<agentic-implement>/references/evidence.md`,
then integrate per policy and close assigned work. If scope, uncertainty, visual choice or risk
exceeds the route, re-triage **before dependent code**; preserve valid work and enter only missing steps.

## Step 1: focused reading and research

Use `references/reading-context.md` and `assets/reading.template.md`: `path:line` facts, approach
and **0–3 evidence-based suggestions**, without quota or invented scope. Reuse valid research.
When triggered, `references/current-research.md` bounds unresolved axes at the lockfile version
with primary dated sources. Otherwise record “local evidence sufficient”; no empty research file.

Web research: follow `<agentic-design>/references/modern-web-guidance.md`; carry evidence into briefs.

Done when Reading holds `path:line` facts, the approach and 0–3 suggestions.

## Step 2: close the frontier

Show Reading; ask only material unknowns using `references/questions.md` and, for UI,
`<agentic-design>/references/ui-questions.md`. **Checkpoint 1** needs an unresolved answer; an empty
frontier continues without an interview. Preserve settled choices; writers do not grill.

Done when every material question has an answer and origin, or none is open.

## Step 3: select UI mode

No UI: continue. Preserve caller mode: settled correction → targeted adjustment; approved direction
→ build; material visual choice → variants. Invoke sibling `agentic-design` or read/follow
`<agentic-design>/SKILL.md`; `<agentic-design>/references/variants-mode.md` owns variants/proof.
**Checkpoint 2:** human/delegated choice goes in `choice.md`, cited by spec. Prototypes never
integrate; missing proof stays unverified.

Done when no UI, or the mode is named with its choice and proof status.

## Step 4: spec, plan and tasks

Read `references/spec-kit.md`; without adopted Spec Kit use `assets/light-spec.template.md`,
retaining Complete security/acceptance scope. Record/commit inputs per project policy; no forced install.

**Complete gate:** show the summary; obtain “proceed” if authorization covering it is missing.
**Standard notice:** summary/stop instruction, then proceed. **Plan only:** deliver and stop.
Existing approval/delegation counts.

Done when spec, plan and tasks exist and the track's gate or notice is met.

## Step 5: implement or delegate

Who codes: `<agentic-implement>/references/task-routing.md`, “Who writes”. For lanes:
`references/implementation.md` §1–§2 scope, §3 brief, §4 launch, §5–§6 combine. Only independent
lanes run in parallel; dependencies are sequential, ~3 lanes a ceiling. Use
`assets/agent-brief.template.md` and `<agentic-implement>/references/choosing-the-agent.md` §1–§4
for actual handoffs.
Pass a UI writer its exact build/targeted capsule, rules, baseline and proof. Jobs without
subagents receive writer tasks, never panels. Mechanical batches need an approved playbook
(`references/implementation.md` §4); existing approval counts. Gather material blockers together.

Done when implementation is combined and the integration gate is green on that state.

## Step 6: independent review and verification

Invoke sibling `agentic-code-review`, or read/follow its `SKILL.md`; handoff fields live in
`references/review-and-delivery.md` “Review”. UI includes the selected mode/baseline and exact
`<agentic-design>/references/review-mode.md`. Follow its risk, lens and bounded-round rules;
reproduce Important findings before fixing. Open Important at the limit stops delivery.
Reuse exact-state proof via `<agentic-implement>/references/evidence.md`; run missing/invalidated
checks. Empty/skipped checks are not green; missing independence stays explicit. Applicable test
“Traps” live in `references/review-and-delivery.md`.

Done when every Important has a response and required proof is valid.

## Step 7: integrate and deliver

Follow `references/review-and-delivery.md` “Delivery” for integration/commit/tracker. Record an
escaped/repeated class as a lesson in `<agentic-code-review>/references/learning.md`'s location.
Deliver change, proof and limits; no hidden scope or unauthorized external action.

Done when authorized integration and final handoff are complete.

## Board and optional tools

Use an adopted board only: “Source and copies” in `<agentic-project>/assets/board/README.md`;
first use: `<cli> help`. Only the orchestrator publishes; workers use CLI. Otherwise use the
existing log, without setup/warnings. Tooling: `references/tool-integrations.md` when needed.
Without delegation use allowed sequential work; disclose lost independence.
