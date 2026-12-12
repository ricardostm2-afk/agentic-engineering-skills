# Panel, consolidation and rounds (steps 0, 2–6)

Adapted from https://claude.dev/blog/solving-code-review-at-anthropic/: parallel reviewers,
confirmed findings before the author sees them, severity labels, bounded rounds. Adapted to trunk
work without PRs and an orchestrator (you) launching reviewers.

## §1 Fixed point

- **Base** and **reviewed SHA** (the tip under review). Review applies only to that SHA.
- Diff: `git diff <base>...<reviewed-sha>`; commits: `git log --oneline <base>..<reviewed-sha>`.
- Intent: spec, request, PR description or commit messages, and plan if present.
- Approved research, if the project has it: standards lens checks new dependencies and patterns against it.
- Closed findings from previous rounds, with each response.
- With UI, exact `<agentic-design>/references/review-mode.md` path, selected mode, chosen variant
  or preserved baseline, screenshots and required proportional proof.

**Rules come from the base.** A change must not be able to rewrite the check that judges it. Read
`REVIEW.md`, `AGENTS.md`/`CLAUDE.md` review rules, reviewer briefs/agent definitions and gating
config (hooks, CI, classifier, eval graders) as they are at `<base>` (`git show <base>:REVIEW.md`),
not at the reviewed SHA, and pass that version in the brief. When the diff changes any of them, the
new version does not judge this change: review the rule change itself (raise lenses as for hooks/CI,
`risk-levels.md`), name it under “Direction”, and leave it to the human to approve. Also flag a diff
that weakens a test or oracle covering code it changes (deleted assertion, loosened expected value,
new skip).

**Reuse before launching.** Keep one review record in the existing brief/report for the whole
change: base/SHA, intent and policy, reviewers with assigned questions/lenses, covered scope,
findings/responses, proof and review calls used (§3). Pilot, lane, UI, fix and final delivery share
it; a skill/role transition does not reset review or its budget. No separate tracking file is needed.

Before each call name its **uncovered question**. Reuse a prior report when its reviewed change,
intent, rules and relevant callers/contracts/dependencies/configuration still match. A later SHA
alone is neither proof of invalidation nor permission to reuse: demonstrate unaffected scope;
rebase/integration follows §9. Partial coverage leaves other scope and interaction risks open.
Review only those gaps and changed assumptions. If nothing is uncovered, return the existing
report/proof; do not request another opinion unless the user/project explicitly requires it.

## §2 Reviewer worktree

- You create one per reviewer **outside the repo**, detached at the reviewed SHA:
  `git worktree add --detach "<tmp>/review-<topic>-<lens>" <reviewed-sha>`. `<tmp>` in order:
  project/user temporary folder; session scratchpad if available; only without either,
  `${TMPDIR:-/tmp}`. On macOS `$TMPDIR` is `/var/folders/…`, usually outside authorized folders,
  causing approval on every write. Brief includes worktree path and acceptance test folder
  (`<tmp>/acceptance-<topic>/`). Never the session tree, including for Codex or another agent.
- Reviewed production stays read-only: read it with `git -C <wt> …` and leave no commits, source
  edits, generated files or other mutations there. The same reviewer may write and run its focused
  independent acceptance test only in the brief's `<acceptance-tmp>` outside the worktree, referring
  to the exact reviewed SHA. Give that reviewer the required scratch Write/Bash capability;
  do not add another agent by default. Missing capability is blocked/unrun proof, not a pass.
- `<base>` is `git merge-base <trunk> <reviewed-sha>` (remote trunk, for example `origin/main`),
  recalculated each round; on a branch based on another unintegrated branch, use that branch's
  merge-base and review it separately.
- A command reviewing only uncommitted work runs after `git -C <wt> reset --soft <base>` (leaving
  `<base>..<reviewed-sha>` uncommitted), then restore HEAD with
  `git -C <wt> reset --soft <reviewed-sha>` before checking.
- Claude Code's `/security-review` **is not such a command**: it reviews `git diff origin/HEAD...`
  in its folder, empty after that reset (the lens would report “0 Important” without seeing anything).
  Run in `<wt>` at reviewed SHA, without reset; it counts as security lens only when
  `git -C <wt> merge-base origin/HEAD <reviewed-sha>` equals `<base>`. Otherwise (stacked branch,
  different `origin/HEAD`), use a subagent with the brief.
- A fresh worktree has no dependencies installed: reviewer does not install them in the repo
  tree. Use prepared dependencies without mutations or a scratch harness. If a test cannot run
  within this boundary, proof is “how to reproduce” (command and expected result), marked unrun.
- End with `git worktree list`, empty `git -C <wt> status --short` (nothing changed), then
  `git worktree remove <wt>`. Report a dirty worktree before removing it.

## §3 Lenses, model and ceiling

All lenses and verifier use the user's **review model**; without a rule, for example Opus 5.5
medium in Claude and gpt-6.1-sol medium in Codex (example model names; the project picks its own). An explicit separate verifier model/effort wins.
Provider is the orchestrator's; use the other only on explicit human request
(`<agentic-implement>/references/choosing-the-agent.md` §3). The code's writer does not review it.

| Lens | What it seeks |
|---|---|
| Correctness | does code do what it says on every path? Read callers and consumers, including outside diff (`git grep` names). In a fix, root cause: fixing symptom but leaving cause is Important. Name the class and seek other instances in the diff. For deletions (function, route, flag, file), require three proofs: history (`git log -S<name>`: why it existed), indirect uses (runtime-built names, strings, enums, wrappers, schemas, consumers listed by `REVIEW.md`), and live configuration (environment variable, flag enabled for a customer). Found use is Important; production-only information becomes an integrator question; deleting killswitches, permanent flags or incident paths goes to the human with a recommendation |
| Spec | only with written intent: what is missing, unrequested, or looks done but is not. Plus reviewer acceptance test below |
| Standards | documented repo rules; a new pattern where one existed; dependency or capability outside approved research; `AGENTS.md`, `CLAUDE.md`, `REVIEW.md` or doc lines made false by the change |
| Security | follow `references/security-lens.md`, the single operational checklist; `/security-review` may implement it under §2 conditions, counting as 1 |

- **Reviewers per level**: **Standard** groups its required lenses in one fresh-context reviewer.
  **Complete** uses two: correctness with security, and spec with standards. Assign each question
  to one owner; do not give both the same full-review brief. UI/docs lenses join the relevant
  reviewer, not another agent by default. Security and all other required lenses remain covered.
  Confirmation uses §6; an Important does not by itself justify a third reviewer.
  Assign each baseline check/acceptance artifact to one owner and share its results; other reviewers
  run only missing proof for their questions, not the same suite per lens.
- **Reviewer acceptance test** (spec lens): derive the criterion from intent before reading author
  tests. **Complete** needs independent acceptance evidence: reuse a valid prior independent
  artifact for that criterion, otherwise the same reviewer writes and runs it in authorized
  `<acceptance-tmp>` outside the review worktree, against the exact reviewed code. Production remains
  read-only; no extra test author. Return the file unchanged for integration. **Standard** describes
  the check; **Quick** has none. A handoff/round alone does not require another artifact or run.
- **Silence the verifier** (correctness lens): search added lines for disabling typecheck or lint
  (or language equivalents):
  `git -C <wt> diff -U0 <base>...<reviewed-sha> | grep -nE '^\+.*(@ts-ignore|@ts-nocheck|@ts-expect-error|as any([^[:alnum:]_]|$)|eslint-disable|# *type: *ignore|# *noqa|//nolint)'`.
  Each occurrence needs a same-line reason (`@ts-expect-error <why>`,
  `eslint-disable-next-line <rule> -- <why>`). Missing reasons, or haste rather than decision
  (“to compile”), are Important in production code because a check passes without proving, and
  Nit in tests. A decision reason (wrong library type, linked issue) is not a finding.
- **Safety fact** (correctness lens; Complete, or a small diff under something widely depended on):
  name the one or two facts the change is safe because of and prove them as far as is cheap,
  following `blast-radius.md`. A run needs a scratch folder granted in the brief on §2's terms
  (outside the worktree, no installs); without one the proof stops at `traced:` and says so. Report
  `Safe because: <fact> — <rung and proof>` or `Safe because: unproven — <what is missing>`. It
  adds no reviewer or call, and an unproven fact is never reported as safe.
- **No coverage number as gate**: keep the test failing on base, assertion integrity and guard
  mutations. Missing coverage numbers are not findings.
- Specialized lenses enter only when `REVIEW.md` defines them or diff requires them, replacing
  one above or adding within the ceiling: UI (`<agentic-design>/references/review-mode.md`,
  detector and proportional screenshot evidence), docs, “fail-open guard / test unable to fail”, migrations.
- Lenses are questions assigned to reviewers, not one subagent each. A generic review skill/command following its own method
  bypasses brief and `REVIEW.md`: do not use it as a lens (`/security-review` is the security exception).
- **Ceiling: 4 review calls per change**, across skills and rounds, unless explicit project/user
  policy says otherwise. Each fresh or resumed reviewer, verifier, pilot/variant critic, or command
  acting as a reviewer counts once. Reading a lens reference and deterministic checks are not
  agents. Record used/remaining calls; do not relabel a reviewer as a validator to avoid the limit.
  Reuse an independent reviewer for a focused follow-up; do not add a fresh context for a handoff.
  Fixing uses the existing author where possible and is not review. The ceiling is not a quota;
  if required uncovered review cannot fit, stop with §9's summary, not an unreviewed approval.

## §4 Brief

One brief per reviewer from `assets/reviewer-brief.template.md`: fixed point, worktree, level and why,
intent, closed findings, lens, rules and report format. Read project `REVIEW.md` first (base version,
§1); it overrides brief. When `REVIEW.md` has a **Reliability checklist**, match each item's trigger
against the diff yourself and put only the matched items (usually 3–10) in the brief, as questions
with their check and origin. Unmatched items stay out of every brief. Include only assigned questions, uncovered scope and relevant earlier coverage. From round 2
onward returning lenses share one brief; resume the earlier independent reviewer when available.

The brief never grades or excuses a specific issue in advance (“do not flag”, “at most a Nit”,
“the plan chose this”) to spare a round. Lens assignment aside, only closed findings with their §8
response, the approved direction (§7, “Direction”) and project rules may set an issue aside.

Reviewer reads brief, project rules (`REVIEW.md`, `AGENTS.md`), and referenced sections only,
nothing else from this skill: `SKILL.md` is the orchestrator process. A project's reviewer agent
definition must not tell it to read that either.

Retrieval packets may locate evidence under `<agentic-implement>/references/context-retrieval.md`;
they never narrow required review to a summary. Reviewers inspect the actual assigned diff and
relevant sources, without a nested retrieval team or an extra packet-review agent.

## §5 Consolidation

You, before findings reach the author:
1. combine lens reports;
2. deduplicate by **file + class** (keep best proof);
3. cut **Nits to 3 total**;
4. put Pre-existing on one line;
5. read lenses' “Level” and “Direction” lines and decide (§1 of `risk-levels.md`);
6. write first-line counts, or `0 Important — nothing to fix`;
7. run `node <skill>/scripts/validate-report.mjs <report.md>` (exit 0).

## §6 Confirmation

- **Confirm from proof first.** Inspect the finding's actual reviewed-SHA evidence. A valid observed
  failure or concrete code/document contradiction needs no second agent merely to repeat it.
- **Verifier**: at most one, in round 1 and inside §3's budget, only for a material unresolved claim,
  conflicting evidence, or an explicit project requirement. A Complete label, hook/CI/installer
  change or Important count alone does not trigger it. Pass only unresolved findings and their
  exact source/proof; the verifier follows the path to effect and returns confirmed, refuted with
  evidence, or no verdict. It does not search for new findings or repeat the full review.
  Prefer an existing independent reviewer who neither wrote the code nor originated the claim;
  otherwise use one fresh verifier. Its focused follow-up still counts as a review call.
- **No verdict = not confirmed**, never “safe”. Keep it under “Not confirmed”; unresolved required
  coverage or a plausible unrefuted security effect blocks integration. Missing capability is not
  evidence a finding is wrong. Resolve with scoped evidence or use the bounded escalation in §9.
- **Failing baseline before fixing**: the existing author reuses verifiable matching RED evidence
  under `<agentic-implement>/references/evidence.md`, otherwise reproduces the finding. Then prove
  GREEN on the fix. Never fix speculation or rerun an unchanged failure just because the role changed.

## §7 Labels and proof

- **Important**: worsens behavior, loses/exposes data, breaks callers, or lets a check pass without
  proving. An unanswered security Important blocks integration. Grade by what a person using the
  software gets if it ships: neither the spec's silence about the input nor the author's stated
  reason lowers it; only a recorded decision makes it **intentional** (§8).
- **Nit**: anything else worth a line. At most 3 per consolidated report; no round or own commit.
- **Pre-existing**: defect already on base. Signal: line outside `git diff -U0 <base>..<reviewed-sha>`
  hunks, `git blame` before base. One report line, outside backlog and this fix. An outside-diff
  line made false by the change (doc, caller, old code brought into guard scope by a rename/move)
  is Important, not Pre-existing.
- Style, formatting, names are not findings unless behavior changes: lint, formatter and hooks own them.
- **Required `file:line` proof** from actual reading, not guessing by name:
  - code: effect and reproduction (red test, command, screenshot). `reproduce:` starts with how
    far the proof got (`ran:`, `traced:` or `read:`, `blast-radius.md`); an Important left at
    `read:` when a run was cheap says why;
  - docs/standards: doc line and contradicting code/tree line (or `absent: <path>` for nonexistent citations);
  - dependency outside research: manifest diff line and absence in approved research.
- **A number the change claims** (faster, smaller, cheaper, a score) is read against
  `<agentic-implement>/references/measurement.md`. Without run count, spread and a check that the
  work happened, the claim is unproven: Important when the change exists for that number or trades
  correctness, simplicity or cost for it, otherwise a Nit. Unproven is not “false”.
- Search class across whole diff; instances outside are Pre-existing.
- Challenging approved approach is not a finding: goes to “Direction”.

## §8 Responses

Return scoped corrections to the existing author, or let the orchestrator implement when allowed.
A new writer is justified by unavailability, distinct specialist work or useful parallelism;
never one new author per finding. Preserve the selected writer's model and project ownership.

Every Important gets one response with a short reason:
- **fixed**: commit and passing proof (red → green test; corrected doc line);
- **wrong**: contradicting `file:line` or a valid attempt disproving the claim; missing setup is unconfirmed;
- **intentional**: decision location (decision, ADR, `REVIEW.md`);
- **does not matter**: why, from integrator or human.

Responses measure noise: many “wrong”/“does not matter” mean reviewer flags what it should not (`learning.md`).

**Feedback from outside the panel** (a person's PR comment, a review bot, a pasted review) is a set
of claims, not findings yet. Read all of it before changing anything; when an item is unclear, ask
about it before implementing the others, since items are often linked. Check each claim against
the code at its SHA with §7's proof, then give it one of the four responses: a suggestion that
does not hold for this platform, version or caller is **wrong**, with the line that shows it; one
that would reverse a recorded decision is **intentional**, with its location, and the human decides
whether to reopen it. Asked to build something out “properly”, search for its callers first: code
nothing uses is a candidate for removal, not for growth. Fix one item at a time with its own proof
(§6); the fixes are a new diff under §9. Answer each comment in its own thread with the commit or
the evidence. Posting outside the repository needs the human's authorization; without it, the
answers go in the handoff.

## §9 Rounds

<!-- card:review -->
Classify every new diff before exceptions; required lenses still apply. Reuse only matching proof.
At the round/agent limit with an open Important, stop for the human; never silently add a round.
<!-- /card:review -->

**Classify every post-review diff first.** Before considering any exception below, inspect and
classify the actual new diff with `risk-levels.md`, including metadata, an Important fix with proof,
an unchanged acceptance-test file, or a rebase/conflict change. Record the level and required lens
set. If risk adds a required lens, review that diff with **only newly required lenses**; do not
repeat already satisfied lenses or reopen closed findings. The exception cannot waive this review.
Keep the existing round/agent limits: if the necessary review would exceed either, go to the human
with the summary rather than silently adding a round. Same-risk, narrow, proven fixes remain
eligible for the exceptions after this classification.

Classification and checking an exception are orchestrator work, not a new review-agent call.
**Partial first round.** A pilot/lane may review part of the already planned change in round 1,
declaring pending scope and integration questions in “Not read”. First-time coverage of that
declared scope completes round 1; every call still consumes §3's budget. Reclassify each new diff.
Changes to already covered code or assumptions follow the ordinary post-review rules below.
Never relabel a completed review, unplanned scope or changed covered scope as pending first-pass
work to reset limits. Partial coverage cannot authorize integration; all required coverage must close.

- **Level limit**: 1 requested Quick, 1 Standard, 2 Complete. An Important fixed with proof and an
  integrator-checked diff needs no round (exceptions below), so most changes end in round 1.
- From round 2: diff `<previous-reviewed-sha>..<reviewed-sha>` and closed findings list, never
  repeated (reopen only if new diff restores same effect on same lines). Only lenses with open
  Important findings return, combined in one agent when possible, plus lenses required by this
  round's level check. Resume a previous independent reviewer with the delta and evidence;
  no full-panel restart or repeated acceptance artifact. Verifier does not return.
- **At limit with an open Important**: stop and go to human with summary (open findings, responses,
  rounds run, unread diff, recommendation: another approach, split, accept with reason). No silent extra round.

**Commits after reviewed SHA.** After the classification above confirms no required lens is
missing, these do not open a round:
- metadata (lessons, `Review:` line, radar, retro);
- fixing an Important from the last round with proof (red → green; doc line and its former
  contradiction) and integrator-checked diff (only what the finding identifies);
- reviewer acceptance test integrated unchanged (empty diff against delivered file), red before
  fix and green afterward.

After initial candidate coverage is complete, any other code (resolved conflict, fix without proof,
new change) opens a round on that diff only;
with limit reached, go to human. Reuse exact valid verification output under
`<agentic-implement>/references/evidence.md`; review acceptance never substitutes for integration proof.

**Trunk into branch** (merge or rebase): `git diff <reviewed-sha>..<head>` now includes trunk code,
not to be reviewed. With `<new-base>` = recalculated `<base>`, review remains valid only if **every**
range-diff line is an equal pair (`<n>: <sha> = <n>: <sha> <subject>`; range-diff ignores merges)
**and** every branch merge has empty remerge-diff (without `--first-parent` it would include trunk's
internal merges):

```bash
(
set -o pipefail
rd=$(git range-diff --no-color <base>..<reviewed-sha> <new-base>..<head>) || { echo "range-diff failed: invalid"; exit 1; }
[ -n "$rd" ] || { echo "empty range-diff: invalid"; exit 1; }
printf '%s\n' "$rd" | grep -vqE '^ *[0-9]+: +[0-9a-f]+ = +[0-9]+: +[0-9a-f]+ ' && { echo "unequal pairs: review those"; exit 1; }
for m in $(git log --merges --first-parent --format=%H <reviewed-sha>..<head>); do
  [ -z "$(git show --remerge-diff --format= "$m")" ] || { echo "merge $m resolved conflicts: review remerge-diff"; exit 1; }
done
echo "only equal pairs and clean merges: review valid"
)   # subshell: exit does not close your shell
```

Even when review remains valid, validate the new combined state under
`<agentic-implement>/references/evidence.md`; equal patches do not establish runtime compatibility
with a changed base. Classify branch changes/remerge-diffs before using a post-review exception.

A wrong SHA or empty range makes range-diff fail or return empty; this **does not** count as review.
When invalid, round covers only changes: `!` (changed patch, even just context), `<` (removed commit),
and each conflicted merge's remerge-diff; `>` (new commits) follow cases above. Rebase can produce
`!` without conflicts, just changed context: when repo allows choice, bring trunk by merge.

## §10 How to undo and the `Review:` line

- **How to undo**, in integration commit body (commit or merge joining trunk; PR description if
  applicable): list commits with `git log --oneline <first-commit-parent>..<integrated-head>`
  (includes accepted fixes without rounds); without merges, `git revert --no-edit <parent>..<integrated-head>`;
  with an integration merge, `git revert -m 1 <merge>`. For migrations/external actions give specific steps.
- **`Review:`**, same body, one line:
  `Review: <reviewed-sha> · <level> · <r> rounds · <i> Important (<c> fixed, <e> wrong, <t> intentional, <n> does not matter) · <k> Nits · <p> Pre-existing · classes: <…>`.
  Add `calls: <used>/<budget>` from the shared record. This is the only home of risk, undo and
  review; spec, retro and board point here.
- If repo rules give fields other names/locations, those apply; this skill and siblings always
  call the field “How to undo”.
