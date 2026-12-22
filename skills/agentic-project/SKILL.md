---
name: agentic-project
description: >-
  Sets up or resumes a new project, or prepares an existing repository for coding agents.
  Starts with minimal bootstrap; adds architecture, parallel work, planning, board or Spec Kit
  only when needed. Use agentic-feature for work inside an already prepared project.
---

# agentic-project

Prepare only what the requested work needs: scope, applicable rules, exact commands and evidence
that verification works. Default to **minimal bootstrap** for a small or existing repository.
Unselected modules are out of scope, not unfinished work.

`<skill>` is this folder; scripts run from the intended repo or use `--dir <repo>`. Host/lookup:
`references/host-compatibility.md`; callers use `$AGENTIC_PROJECT_DIR`. Resolve conditional siblings
`<agentic-feature>` (`$AGENTIC_FEATURE_DIR`), `<agentic-design>` (`$AGENTIC_DESIGN_DIR`),
`<agentic-code-review>` (`$AGENTIC_CODE_REVIEW_DIR`), `<agentic-implement>` (`$AGENTIC_IMPLEMENT_DIR`) and `<agentic-architecture>`
(`$AGENTIC_ARCHITECTURE_DIR`) only when needed. Tool presence is not installation/publication approval.

## 1. Select scope and resume

State repo, **new** or **adopt**, and route/modules; act the same turn. Read applicable instructions,
docs, manifests, CI and git status; project rules win. Resolve directory ambiguity first
(`references/phase-0.md`); never initialize Git in a home or multi-project directory.

| Module | Select when | Read only then |
|---|---|---|
| **Minimal bootstrap** | Default for agent setup; scope, commands and rules suffice | `references/minimal-bootstrap.md` |
| **Architecture** | Unresolved material stack/boundary choices, new product or explicit assessment | Phases 0–3; `references/architecture.md`, `references/architecture-research.md` |
| **Parallel setup** | Concurrent writers need ownership, worktrees and shared checks | Phase 4; `references/git-environment.md` |
| **Spec Kit** | Requested, adopted or needed for the full spec workflow | Phase 5; `references/skills-map.md` |
| **Planning** | Requested initial backlog or team work process | Phases 2, 8–9; `references/methodology.md` |
| **Board** | Persistent coordination or a visible tracker is useful and wanted | Phase 7; `references/board.md` |
| **Agent instructions** | Selected modules need a rules/commands entry point | Phase 6; `references/agents-md.md` |
| **Guardrails** | Long or cloud sessions, irreversible commands, or guardrails requested | `references/guardrails.md` |
| **Verification** | Runnable surface (app, CLI, service) with no repeatable way to boot and drive it, or verification requested; release checks stay optional | Phase 6; `references/verify-skill.md` |

Select modules for actual needs, even for full setup. They are independent unless a specific input
is required; an existing tracker may satisfy planning. Read only selected phase references.

Resume selected modules using current criteria and valid evidence. Preserve unrelated work and
accepted ADRs (`references/architecture.md` §6). Optional files do not force migration. Do not
create empty artifacts or future-phase pointers to make every phase look complete.

## 2. Rules while preparing

- **Questions:** infer first; ask only material unknowns, with recommendation, one dependent
  question at a time. Reuse delegation/approval. Store lasting decisions in the existing location.
- **Adoption:** preserve working rules/integrations. Show scoped instruction/hook/config diffs;
  apply authorized changes. Ask only new scope/authorization, not repeated approval.
- **Commands:** discover runtime/package manager, exact install/run/check commands and directories,
  protected paths and prerequisites. Record command/result proof; blocked/unrun means unverified.
  Do not require Node or another optional tool for a module not selected.
- **Research:** only changed/new components, material unknown support/security/API currentness,
  or explicit research. Reuse evidence for matching version/target/decision; do not refresh the
  entire stack. Follow `references/architecture-research.md` only when triggered. Do not state
  current prices, versions or support from memory.
- **Risk/UI:** retain project rules and selected design mode; unchanged UI needs no variants.
  UI checks belong only to a selected protocol.
- **Capabilities:** use the session's authorization and observed host capability. A host name
  does not prove `.git` is read-only; attempt an authorized scoped action before escalating.
  Follow `references/host-compatibility.md` for concrete blocks; never weaken denied controls.
- **Boundaries:** no secrets in code/chat; synthetic personal data in fixtures. Production,
  real-data deletion, payments, publishing, accounts, remote creation and DNS need applicable
  explicit authorization. Setup alone does not grant it. Do not switch providers automatically.
- **Commits:** one logical authorized unit, explicit `git add <paths>`, existing gates and push
  policy. Preserve unrelated staged work; no artificial commit per phase.

## 3. Close the selected route

Minimal bootstrap ends at its checklist. Otherwise check only selected “Done when” clauses and
links. Paths must exist; unrun commands remain labelled. Sync an adopted board only. Do not
create optional process artifacts merely to close a smaller route.

Deliver the change page (`<agentic-implement>/references/change-page.md`), readiness, changed files,
proof and blockers/owners. Setup is complete without asking to
start another feature. Continue via `agentic-feature` only if implementation was already requested.

## Optional phase references

Stable phase numbers are not a required sequence. Read only selected procedures:

| Procedure | Scope/support |
|---|---|
| `references/phase-0.md` | Context/directory; decisions template only for lasting content |
| `references/phase-1.md` | `references/prerequisites.md`; optional environment checker |
| `references/phase-2.md` | `references/project-grill.md`; invoked methods via `references/skills-map.md` |
| `references/phase-3.md` | Architecture/research references; radar only if useful |
| `references/phase-4.md` | `scripts/prepare-repo.sh`: dry run, `--show <file>`, authorized `--apply`; `--with-ui` when needed |
| `references/phase-5.md` | Project-local Spec Kit |
| `references/phase-6.md` | Agent instructions and optional CLAUDE/REVIEW bridge |
| `references/phase-7.md` | `assets/board/README.md`; `assets/board/artifact-sync.md` before authorized sync |
| `references/phase-8.md` | Selected ongoing methodology |
| `references/phase-9.md` | Existing tracker or `docs/backlog.md` |

Missing delegation permits sequential work; missing web means “not confirmed (no web)”. A selected
board can use CLI/Markdown; only the orchestrator publishes/syncs. Missing Spec Kit permits light
spec. Fallbacks do not select modules. `assets/AGENTS.template.md` is a menu, not a checklist.
