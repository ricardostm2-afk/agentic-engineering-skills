---
name: agentic-architecture
description: >-
  Assesses architectural friction in existing code, designs boundaries/interfaces, or hands
  an authorized refactor to agentic-feature. Assessment ends with evidence and priorities.
  Use agentic-project for a new project, agentic-fix for a bug and agentic-feature for a feature.
---

# agentic-architecture

Identify where architecture makes real changes harder. Recommend simpler interfaces hiding
meaningful complexity, with code evidence. Preserve repo rules, accepted ADRs and domain terms.

Host/lookup: `<agentic-project>/references/host-compatibility.md` (`$AGENTIC_PROJECT_DIR`). Resolve
`<agentic-feature>` (`$AGENTIC_FEATURE_DIR`) for execution, `<agentic-implement>`
(`$AGENTIC_IMPLEMENT_DIR`) for refactor tests, and `<agentic-design>` (`$AGENTIC_DESIGN_DIR`) only
for an actual page. Without a Skill tool read the resolved file; never invent commands/providers.

## 0. Select the stopping point

Infer and state scope; preserve the user's selected candidate, decisions and authorization.

| Mode | Complete when |
|---|---|
| **Assess** (default) | Evidence, priorities and limits are delivered after step 3 |
| **Design** | Necessary interface/seam/test decisions are documented after step 5 |
| **Refactor** | The agreed scope enters agentic-feature's authorized execution path |

An assessment needs no candidate-choice gate, grill, alternatives, ADR, HTML or implementation.
Text with evidence and a useful diagram is the default; a small module needs no page or agents.
Choose HTML only when requested or substantial navigation/comparison helps. Delegate independent
areas only when useful; do not widen a named module into a repository audit.

## 1. Domain and constraints

Read applicable `AGENTS.md`/`CLAUDE.md`, relevant glossary, accepted ADRs, architecture docs and
area map if present. Do not create missing artifacts; state relevant absences. Read
`references/vocabulary.md` for this method's meanings of module/interface, deep/shallow,
seam/adapter, locality and deletion test; project vocabulary supplies domain names.

Identify constraints affecting the selected area. Accepted ADRs are not silently reopened: a
conflicting candidate must show real friction, the exact ADR and why revisiting it is warranted.
Exclude theoretical refactors forbidden by established decisions.

## 2. Candidates with evidence

Start at the named pain point. Without one, select a bounded discovery area/window. Inspect actual
callers, imports, internal access, interfaces and tests. Look for scattered concepts, thin wrappers
that expose as much complexity as they hide, coupled internals, and behaviour difficult to test
through a public interface. A pure function or small file is not itself an architectural defect.

Measure relevant callers/internal uses and interface burden with `file:line` and the checkout SHA.
For history-based discovery, change frequency or co-change comparisons, read
`references/assessment.md`: declared window, exact commands, per-commit counts and no invented
frequency when history is absent. A narrow assessment can use local callers/tests and the actual
change requirement; mark omitted measures **unmeasured**, never zero.

Use the deletion test as explicit counterfactual reasoning: where would complexity go? Count/show
callers when claiming it would reappear in N places. Classify dependencies with
`references/deepening.md`. Each candidate needs scope/files, a specific problem, category, evidence
and a reason deepening would reduce future work. Separate observed defect, hypothesis and speculation.

## 3. Findings and priorities

Deliver in chat or requested document using `references/report.md`'s evidence fields, not a fixed
page template. Lead with recommendation/implication; rank **strong**, **worth exploring**,
**speculative**, then measured change frequency within that strength. Explain unmeasured values.
Cite sources, checkout/window and limitations, including any ADR conflict.

A current-state diagram may clarify coupling. A proposed deepening is a hypothesis until designed;
assessment does not require before/after diagrams for every candidate. **Assess stops here**.
Do not ask “Which candidate?” as a completion gate or start a refactor. For actual HTML, the
report reference's browser/detector checks still apply; text needs no UI tooling.

## 4. Resolve a candidate only when needed

For design/refactor reuse the supplied candidate or explicit delegation. Ask only when choosing
among material directions changes scope, product commitments or a hard-to-reverse decision;
give a recommendation. “You choose” counts; record delegated origin and proceed without another
confirmation. If declined, deliver findings; lasting rejection may justify an ADR under
`references/grill.md`, temporary preference alone does not.

## 5. Design to the uncertainty

Use `references/grill.md` only for material unresolved questions. Investigate facts yourself;
ask one dependent question with recommendation. Do not interview to fill a table.
Use `references/design-it-twice.md` only for materially different interface/seam trade-offs or
requested alternatives. Compare two real options then; a local refactor with an established
interface can keep it. A third alternative needs an unresolved question. Subagents are optional.

Keep `references/deepening.md`'s seam/test rules: dependency category informs tests, one adapter
is hypothetical and two are real, and equivalent replacement tests displace redundant tests.
Before removing tests, pin behaviour and prove it unchanged with
`<agentic-implement>/references/tests.md`, “Refactor”.

Design ends when necessary interface (inputs, invariants, ordering, errors/config), seam/adapters,
boundary check and test strategy are clear, with origins: existing ADR, human, delegated or agent within scope.
Confirm only a still-unresolved commitment; do not re-approve an agreed design. Design-only ends here.

## 6. Authorized refactor through agentic-feature

Pass candidate/scope/evidence, agreed interface/seam/adapters, dependency category, hidden
complexity, required/obsolete tests, decision origins, glossary/ADR changes and proof limits.
Do not reopen settled choices. Route/spec/lanes/review belong to `agentic-feature`; carry the
original implementation authorization forward. If execution is deferred, deliver the handoff.
A recommendation alone is not implementation authorization.

## Optional sources

`references/report.md` owns output, `references/assessment.md` owns history commands,
`references/grill.md` and `references/design-it-twice.md` support conditional design work.
Origins/license: `references/origin.md`. Installed codebase-design/grilling methods may supply
background through the common resolver; these stopping points and boundaries take precedence.
