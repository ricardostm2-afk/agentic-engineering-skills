# Implementation and delegation (step 5)

One closed, coherent lane goes to one writer in the session's tree. For several, split ownership,
write briefs and combine verified lanes. Who writes, and when the session codes directly:
`<agentic-implement>/references/task-routing.md`; independent review depends on risk, not who writes.

## 1. Split into lanes

1. List each tasks.md task's created/modified files (plan says which; otherwise confirm in code).
2. Tasks sharing a file share a lane. Dependent tasks follow prerequisites (same lane or sequential lane).
3. **Meeting files** (route index, database schema, component registry, translations, shared config)
   are the main conflict source. Assign one owning lane or prepare yourself in a pre-launch commit
   (“make change easy, then make easy change”): e.g. migration/types first for lanes to consume.
4. Parallel lanes meeting at an interface (route and calling screen): fix signature, request/
   response shape, errors before launch. Both briefs carry agreed interface neither changes alone.
5. Maximum ~3 parallel lanes per feature: integration ceiling, not machine capacity. More means
   feature slices (`references/too-big.md`). Capacity: choosing-the-agent.md §4 in agentic-implement.
6. One lane = vertical slice or coherent part, green independently.
7. **The orchestrator is the sole owner of shared `tasks.md`.** Lanes read their assigned IDs
   but never edit its checkboxes or shared status. They return task IDs, full commit SHA and proof;
   the orchestrator reconciles completion after validating the handoff and combined state.

For multiple lanes, record grouping in `batch.md` from `assets/batch.template.md`: base, owners,
meeting files/guards and order. One direct lane uses the existing plan/log, not another artifact.

Direct execution, including without subagents/jobs, uses §4's compact checklist.

## 2. Prepare worktrees

Only for parallel lanes: one agent, worktree, branch. Two agents in one tree erase each other's work
(one's git add/stash captures the other's files). A single writer uses the session's tree, which you
leave alone until it returns.

```bash
BASE=$(git rev-parse HEAD)            # after preparation commit, if any
git worktree add ../<repo>-<feature>-<lane> -b agent/<id>-<topic> "$BASE"
```

- Follow project's branch/worktree conventions (`AGENTS.md`).
- New worktrees lack dependencies/generated artifacts: run project startup there (dependencies,
  shared-package builds, development environment file); confirm area tests run before agent handoff.
- Native subagent worktree isolation (e.g. launch isolation parameter) may replace manual creation;
  rest of protocol stays.

## 3. Write briefs

Copy/fill `assets/agent-brief.template.md` per delegated lane. It is the subagent/Codex job's only
context: it has not seen conversation, Reading or grill. Reread as that agent:
can I finish without questions? Which exact command proves done? Which files are forbidden?
Any “no” means brief is not closed.

If project launcher requires header (AGENTS.md/CLAUDE.md names launcher/contract), begin with it,
using lane values in that format.

Exclude personal data, secrets, conversation history, open options. Include closed decisions,
exact paths/commands, agreed interface, relevant approved Research rows (avoid repeated research
or rejected choices). UI lane: exact absolute path to
`<agentic-design>/references/build-mode.md` (or `<agentic-design>/references/targeted-adjustment.md` for that mode),
project design rules, chosen variant or unchanged baseline, and required proof. Do not preload the
whole design skill, variants workflow or orchestrator gates into an implementer.

## 4. Execute or launch

- **When delegating**: choose level/model/effort/agent by
  `<agentic-implement>/references/choosing-the-agent.md` §1–§3; launch per §4: Claude subagent (lane
  worktree when parallel) or Codex job through launcher, otherwise codex exec. Prompt is brief; load
  agentic-implement (Codex `$agentic-implement`). Prepended common launcher rules plus brief by
  pointer, as project AGENTS.md/CLAUDE.md specifies. Every delegated lane/job uses launch script when
  available, with choosing-the-agent.md §4 checks; never bypass with direct launch.
- **Direct execution** (“Who writes” allows it): execute lanes yourself with agentic-implement, sequentially
  in one feature branch, without worktrees (one executor cannot collide with itself). Brief shrinks
  to 3-line checklist: agreed interface, forbidden files, proving command. Still perform §3's
  brief test: catches wrong names/examples before code. No formal report: proof goes in log and
  commit message. For a capability block follow `<agentic-project>/references/host-compatibility.md`;
  do not infer access from a sandbox label.
- **Pilot**: use a representative unit when an uncertain repeated transformation could multiply a
  defect. Request early independent review only for that material uncertainty; otherwise use the
  unit's focused proof. Carry discovered classes into remaining work. Reuse reviewed coverage at
  final review and examine only uncovered changes/integration questions, under
  `<agentic-code-review>/references/panel-and-rounds.md` §1/§9 and the same change-level budget.
- **Mechanical batch** (same transformation across files: rename, move, pattern replacement,
  design-system component adoption): one script, not N lanes. In order:
  1. manually transform one unit of each distinct shape; write **playbook** in batch.md:
     transformation, scripted/manual shapes, files, proving command;
  2. human approves playbook before batch (reuse recorded approval covering it; `decision add`
     only with an adopted board): rule, not each file;
  3. script reproduces manual unit byte-for-byte (empty git diff against it) before rest;
  4. one executor runs script, commit per class, green area tests after each;
  5. class review per `<agentic-code-review>/references/maintenance.md`, “Mechanical batch”.

  In sensitive zones (REVIEW.md; otherwise auth, session, money, personal data), playbook does
  not replace diff review: exclude these files from script or review at their level.
- Independent lanes parallel in one message, after pilot where applicable; dependent lanes only
  after predecessor combined/green (§6).
- Record each lane's board `start` only if a board is adopted; otherwise use the existing work log.

**While they run**:

- Do not edit their trees. To change brief, stop agent, correct, relaunch.
- Monitor intervals ≥10 min. Wake orchestrator only for actionable event: end, blocked, decision.
  Batch news in one message.
- Read logs through one command returning at most 40 lines filtered for concrete question.
- At phase changes (spec committed, lanes launched, lanes combined), prepare compaction/new-session
  summary: base/SHAs, briefs, owners, state, decisions, blockers, next step. Compaction rules live
  in user/project CLAUDE.md. Model does not run /compact.
- Work that outlives one sitting (several lanes, a run reviewed after the human steps away, a
  resumed session, a loop of attempts) keeps one append-only decision trail, each row pointing at
  its evidence: `references/decision-trail.md`. Short tasks and one direct lane do not.

**Stop lanes** (human stop after Standard notice or wrong brief): use launching agent's stop tool
for subagent; launcher stop command (or codex exec process) for Codex. Worktrees/branches remain:
nothing entered trunk, nothing to undo; resume/discard later.

## 5. Receive

Each agent returns assigned task IDs, full base/HEAD SHAs and evidence, plus agentic-implement
step 8 and the brief's extra lines (deviations, new data/readers, seen/not touched). `tasks.md`
remains unchanged in lane worktrees. Before combining:

- Inspect saved output and verify its exact state/command/inputs under
  `<agentic-implement>/references/evidence.md`. Reuse valid evidence; run missing or invalid checks.
  “All green” without output is unverified, but a new recipient alone is not a reason to rerun.
- Read scope decisions; correct spec contradictions before combining.
- Dead, expired or empty-return agent did not “find no problems”: unfinished; relaunch or do yourself.
- `blocked: <question>`: collect across lanes, answer as SKILL.md step 5 (decide reversible technical
  matters/relaunch; human matters in one message).

## 6. Combine lanes

Combine on short feature branch (or main if project works directly on trunk and permits it);
main integration is step 7. Lane by lane in dependency order:

```bash
git -C ../<worktree> rebase <feature-branch>      # bring lane above combined work; if the project forbids rebase: git -C ../<worktree> merge <feature-branch>
git merge --ff-only agent/<id>-<topic>             # or project's required merge
<affected-integration-check>                      # prove changed connections before dependent work
```

- Step 6 review applies to reviewed SHA. Later additions (rebase, resolved conflict, fix) follow
  `<agentic-code-review>/references/panel-and-rounds.md` §9: reclassify every post-review diff
  before any exception, add newly required lenses, human at the round/agent limit.
- Each new combined state needs integration proof under
  `<agentic-implement>/references/evidence.md`; exact existing proof may be reused. Equal patches
  after a rebase do not make the old runtime evidence apply to a new base.
- Run the required full integration gate on the final combined state. Earlier combinations need
  focused checks of affected areas/connections; run a full gate earlier only for an intermediate
  release, an explicit project requirement or a concrete risk the focused checks cannot resolve.
- Lane receipt and combining do not launch reviews by themselves. Carry prior coverage and the
  remaining change-level budget to step 6; new review answers uncovered questions (§1/§9 above).
- Resolve conflicts yourself reading both sides/spec; never wholesale ours/theirs. Verify the result.
- After a lane is combined and its evidence accepted, the orchestrator alone marks its task IDs
  complete in `tasks.md`, recording the commit/proof pointer. Reconcile missing IDs or contradictions
  before changing status; a lane's claim is not a completion mark.
- Never force-push shared branch. Rewriting private agent branch before combining is acceptable only where the project allows history rewrites.
- Red after combining: identify causing lane (git bisect if unclear), fix with reproducing test,
  then next lane.
- End: remove only worktrees/branches you created for feature (`git worktree remove`, `git branch -d`)
  after combining. Step 3 disposable prototype branch never integrates: stays through step 6,
  removed at delivery (step 3).
- Record every entering feature-branch `commit` on board.
