# Spec, plan and tasks (step 4)

Turn grill decisions/chosen variant into spec, plan, verifiable tasks; show spec summary at
Complete gate (human “proceed”) or Standard notice (lanes start immediately).

## With Spec Kit (`.specify/` exists)

Run skills in order. Each reads predecessor artifacts from feature folder (`specs/<NNN-slug>/`,
registered in `.specify/feature.json`).

**Which speckit-* to use.** Resolve this repository's active-host integration through
`<agentic-project>/references/host-compatibility.md`: `.claude/skills/` only for Claude Code,
`.agents/skills/` for Codex. Validate the selected name/repo before running its scripts from the
target repo root. Never prefer a stale other-host copy or a skill registered for another repo.

**Where this overrides Spec Kit skills** (written for a nearby human; here stops only at grill,
UI variants, Complete gate):
- analyze's no-edit/remediation question: correct spec/plan/tasks yourself, rerun analyze.
- checklist forbids agent [x] (reviewer-owned): do not mark; assess each in log (met/missing with
  path), summary to gate where human reviews.
- clarify questions: follow point 2 below.

1. **speckit-specify**: description, Reading approach, grill decision table (including delegated),
   excluded scope, UI states, variants/choice.md reference. More decisions mean fewer NEEDS CLARIFICATION.
   - Immediately move existing reading.md, research-notes.md and variants/ into the feature folder
     for their consumers; do not create empty research or variants artifacts for routes that skipped them.
   - Branch: active Spec Kit Git extension creates NNN-slug (specify init --integration claude
     alone does not activate it). Without extension follow project convention, otherwise create
     short NNN-slug before writing.
   - .specify/feature.json is machine-local, ignored by Spec Kit's .gitignore: do not add (git add
     rightly fails).
2. **speckit-clarify** for Complete or markers. Answer from grill log citing decision. Others use
   SKILL.md's circuit/stops criterion: product, money, personal data, irreversible → human with
   recommendation (Complete gate, Standard before dependent lanes); technical/reversible → decide,
   record default origin.
3. **speckit-plan**: request `<agentic-architecture>/references/vocabulary.md` design vocabulary
   (deep modules: small interface, much behavior behind; test seams; one adapter=hypothetical seam,
   two=real); installed mattpocock-skills:codebase-design is same English source. Difficult-to-reverse
   decision/new domain term: ADR and glossary update with mattpocock-skills:domain-modeling.
   Pass existing research-notes.md or the local-evidence decision to speckit-plan as completed phase 0: adopted/grill-decided rows become Decision/Rationale/
   Alternatives in plan's research.md with sources. Plan researches only new Technical Context
   unknowns using current-research.md source/date/hype filter, separate ceiling from 1b: total
   up to 2 searches/3 pages Standard, 3 searches/5 pages Complete.
4. **speckit-tasks** explicitly request (Spec Kit generates test tasks only on request):
   - behavioral tasks each containing test/implementation (red → green inside), never T002 all
     tests then T003 implementation (agentic-implement horizontal slices, `<agentic-implement>/references/tests.md`).
     Merge such output before summary;
   - an end-to-end gesture-to-effect acceptance where applicable, and a real dependency test
     when the feature crosses that dependency (real database, not mock);
   - file paths per task;
   - [P] only without shared files or unfinished dependencies;
   - verification criterion per task (command/observation);
   - UI entry point task (user can reach it).
5. **speckit-analyze**: automatic verification, zero CRITICAL before advancing; correct and rerun.
   HIGH: fix or justify in spec summary.
6. **Complete**: speckit-checklist security (permissions, isolation, validation, secrets, no personal
   data in logs), plus UX for UI (states, accessibility, responsive, agentic-design ui-without-slop.md
   §5 items). Assess without marking boxes; unmet become tasks or gate risks.
7. **Commit** spec/plan/tasks and moved Reading/research/variants: lane worktrees start here,
   briefs point to these paths.

Do not use speckit-implement: step 5 distributes tasks to agent worktrees, which it does not.
The orchestrator alone marks [X] in shared `tasks.md`, after reconciling each lane's returned task
IDs, commit SHA and evidence with the combined state. Lanes never edit shared task status.
speckit-converge is step 6. Do not use discontinued speckit-taskstoissues,
even if init installed it.

## Without Spec Kit

Default to `assets/light-spec.template.md` in the project's specs location. Manually verify each
requirement has a task, each task serves a requirement, and neither contradicts project rules.
Complete still carries security/acceptance decisions and its applicable gate. Missing `.specify/`
does not require an installation question or block work.

Initialize only when requested/adopted or justified and authorized: follow
`<agentic-project>/references/phase-5.md`, selecting the active host's project integration.
Inspect the resulting diff; preserve existing scripts, templates, configuration and constitution.
Do not install another host's integration automatically. Reuse recorded authorization for setup.

## Spec summary: gate (Complete) or notice (Standard)

Same short summary for both:

```
Feature: <name> — track <track>
Spec: <path>

Scope: <3–5 lines of working user-visible result>
Out of scope: <short list>
Decisions: <n> (human <a>, delegated <b>, my defaults <c>) — <table path>
New decisions needing you: <0 or list, each recommendation>
Research: adopted <short list, finding per item>; grill-decided <n>; rejected <n> — <research.md or light spec path>
Risks: <real only, mitigation/undo each>
Tasks: <n> in <k> lanes (<p> parallel, <s> sequential)
Agent plan: <lane → role → main files → Claude/Codex, level>
Completion proof: <commands/screenshots>
Needs your OK after delivery: <production deploy, real-data migration… or nothing>
To stop (notice only): <say stop: I stop agents; branches stay, nothing entered main>
```

- **Gate (Complete)**: show the concrete summary and resolve material new decisions first.
  Ask Proceed / Adjust / Stop only if no recorded approval or explicit delegation covers this
  plan. Reuse authorization already given; do not require the user to repeat “proceed”.
- **Notice (Standard)**: send summary/spec path/To stop line, launch same turn without waiting.
  New human decision gets separate question, only dependent lanes wait. Stop means halt per
  implementation.md §4 “Stop lanes”.
