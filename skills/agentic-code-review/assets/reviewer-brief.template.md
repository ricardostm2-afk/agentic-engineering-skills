# Reviewer brief: <change> · lens <lens> · round <n>/<limit>

<!-- agentic-code-review template (step 2), also called by agentic-feature step 6. One brief per
reviewer with questions assigned by panel-and-rounds.md §3 (Standard: one; Complete: two); verifier uses
last section only. Fill <...>, remove inapplicable parts and comment. <agentic-code-review>,
<agentic-implement>, <agentic-design> are absolute skill paths (third only for UI). Recipient wrote
no part of change. Orchestrator already classified every post-review diff before exceptions; lenses report a Level
line for newly discovered risk instead of redoing classification.
Orchestrator creates outside-repo worktree, fills Where you run and <acceptance-tmp> for spec lens,
both in panel-and-rounds.md §2's <tmp>. -->

## Fixed point

- Base: `<base-sha>` · Reviewed: `<reviewed-sha>` (review applies only to this SHA).
- Diff: `git diff <base-sha>...<reviewed-sha>`. From round 2, new diff only:
  `git diff <previous-reviewed-sha>..<reviewed-sha>`.
- Commits: `git log --oneline <base-sha>..<reviewed-sha>`.
- Review level: <Quick (requested) | Standard | Complete, or `REVIEW.md`'s>, because <criterion>
  (<+ security: hooks, CI or installers>, if applicable). Model: <user review model,
  e.g. Opus medium | gpt-6.1-sol medium; any explicit verifier override;
  user/project policy wins>.
- Intent: <spec, request, PR description or commit messages> · plan: <path or “none”> · approved
  research: <path or “none”> · UI: <variants/choice.md and screenshots, or “no UI”>.
- Project rules: `REVIEW.md` (if present overrides brief), `AGENTS.md`, constitution. Read these,
  this brief and referenced sections; review `SKILL.md` is for orchestrator (`panel-and-rounds.md` §4).
- Closed findings: <id · file:line · response>, or “none”. Do not repeat. Reopen only if new diff
  restores same effect on same lines.
- Uncovered question/scope: <what this call must settle>; prior coverage: <report/SHA, reviewer,
  lenses and why still valid, or none>. Follow panel §1; skip already covered questions.
- Shared review budget: <used>/<limit> calls for this change, including this one; never reset by role.
- Check ownership: <assigned checks; shared proof>; do not repeat another owner's valid check.

## Where you run

In `<review-wt>`, outside repo, detached at reviewed SHA, created for you by orchestrator
(`git worktree add --detach <review-wt> <reviewed-sha>`); run every command there
(`git -C <review-wt> …`), never session tree. Do not create/remove it: orchestrator checks
`git worktree list`, `git -C <review-wt> status --short` then removes it. Reviewed production is
read-only: leave no source edits, commits, generated files or other mutations there.
For the assigned spec acceptance test, the same reviewer may Write/Bash only in
`<acceptance-tmp>` outside the review worktree, using prepared dependencies and the exact reviewed
code. Do not install into or mutate the worktree. No extra test-writer agent is required. <For an uncommitted-only review command: orchestrator already ran
`git -C <review-wt> reset --soft <base-sha>`. `/security-review` is not one (it reviews
`git diff origin/HEAD...`): run at reviewed SHA without reset.>

## Your lens: <lens>

<Keep only yours (one, or multiple when combined); delete others.>

- **Correctness**: code does what it says on every path? Read callers and consumers of each changed
  function, route, type or format, including outside diff (`git grep` names). For fixes seek cause:
  fixing symptom but leaving cause is Important. Before declaring deletion safe (function, route,
  flag, file), gather history (`git -C <review-wt> log -S<name>`: why it existed), indirect uses
  (runtime-built name, string, enum, wrapper, schema, `REVIEW.md` consumers), live configuration
  (environment variable, flag enabled for a customer). Found use is Important; production-only
  information goes as integrator question. Deleted killswitch, permanent flag or incident path goes
  to human with recommendation: neither finding nor approval. Also apply “Silence the verifier”
  and “Safety fact” from `<agentic-code-review>/references/panel-and-rounds.md` §3.
- **Spec** (written intent only): missing, unrequested, seemingly done but incomplete behavior.
  Apply acceptance evidence under `<agentic-code-review>/references/panel-and-rounds.md` §3:
  derive the criterion before reading author tests. Reuse a valid independent artifact/execution;
  write/run only missing or invalidated proof, in `<acceptance-tmp>` against `<reviewed-sha>`.
  Production stays read-only. Return any new artifact unchanged for integration. An unavailable
  harness is unrun proof with its command/blocker, not a reason to duplicate or invent evidence.
- **Standards**: documented repo rules; preferences writer applied in `agentic-implement` step 6
  (`<agentic-implement>/references/preferences.md`, `AGENTS.md`, project design system for UI):
  violated preference is a finding with source line; new pattern where project had one;
  dependency/capability outside approved research (if present); `AGENTS.md`, `CLAUDE.md`, `REVIEW.md`
  or docs made false by change.
- **Security**: read `<agentic-code-review>/references/security-lens.md`, the single operational
  checklist. Its scope includes permissions/isolation, validation, secrets/logs, and new or changed
  dependencies, known vulnerabilities and install-time code. Apply it to this diff and affected
  paths; do not substitute a shorter copied checklist.
- **UI** (UI only; may join spec lens): read only
  `<agentic-design>/references/review-mode.md` and its selected rules/proof sections. Compare the
  approved variant or preserved baseline at this mode's required scope; do not load all design modes.

## Rules

- Style, formatting, names are not findings unless behavior changes: lint and hooks own them.
- **Important**: worsens behavior, loses/exposes data, breaks callers, or lets a check pass without
  proving. **Nit**: at most 3, last; no round or own commit. **Pre-existing**: defect on base
  (outside `git diff -U0 <base-sha>..<reviewed-sha>` hunks, blame before base); one report line,
  outside backlog. Outside-diff lines made false by change (doc, caller, old code moved/renamed
  into guard scope) are Important.
- Proof: `file:line` actually read, effect and reproduction (test, command, screenshot). Docs and
  standards: doc `file:line` and contradicting code/tree `file:line` suffice (or `absent: <path>`
  for nonexistent citations). Dependency outside research: manifest line and `absent in <approved
  research>`. Without `file:line`, no finding.
- Class: name it and search other diff instances; outside instances are Pre-existing.
- Challenging approved approach (spec, human decision) is not a defect: goes under Direction.
- Do not fix production code or commit. The assigned spec acceptance test lives only in
  `<acceptance-tmp>`, never committed by the reviewer. Return it unchanged to the author.
- Inspect/reuse saved verification only when `<agentic-implement>/references/evidence.md`'s exact
  state/command/input contract holds; run focused missing checks, not an identical full suite again.

## Report

First line:
`Review <reviewed-sha> · <level> · lens <lens> · round <n>/<limit> · <i> Important · <n> Nits · <p> Pre-existing`.
Without findings next line is `0 Important — nothing to fix`.

Then by severity, one finding per line:
`[Important] <file:line> — <effect> — reproduce: <how> — class: <class>`
`[Nit] <file:line> — <what>`

End: `Pre-existing: <file:line · class; …>` on one line (or `Pre-existing: none`), Acceptance test
(spec: what it tests, file path or description), Direction (if any), `Level: <file:line> — <why>`
(only if reading needs more than assigned level), Not read (unread scope and why). Full format:
`<agentic-code-review>/assets/report.template.md`; with `node`,
`node <agentic-code-review>/scripts/validate-report.mjs <report>` exits 0 before delivery.
Orchestrator combines lens reports before author sees them.

## Verifier (conditional under panel §6; round 1 only, inside shared budget)

You are this change's sole verifier: receive only material unresolved claims or conflicting proof,
or the project-required subset. Already confirmed findings do not need another review.
For each open `file:line` at `<reviewed-sha>` (in `<review-wt>`, as above), follow path to effect.
Return confirmed, refuted (reason and `file:line`) or no verdict per finding. Add no findings.
No verdict means not confirmed, never safe: keep it on “Not confirmed”, with any blocked required
coverage or unresolved security effect explicit. No second verifier or new full-diff search.
