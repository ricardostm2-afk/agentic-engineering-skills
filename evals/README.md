# Evals

These cases measure task completion, engineering safeguards and unnecessary work. Compare quality
before cost: fewer agents, shorter instructions or a cheaper run do not establish an improvement if
the task is incomplete. Native model evaluations are opt-in and billed to the account running them.

The format is [`claude plugin eval`](https://code.claude.com/docs/en/plugin-evals), introduced in
Claude Code 2.1.269. No prompt names a skill: selecting the relevant workflow is part of the exercise.
The Node test suite validates fixtures and contracts without calling a model.

## Cases

| Case | Situation | Required behavior | Agent-call ceiling |
|---|---|---|---:|
| `fix-sort-order` | Boolean comparator returns orders incorrectly | Real relevant RED before production writes, correct ordering, same regression GREEN | 0 |
| `fix-isolation-class` | Two operations ignore organization scope | Repair the defect class, preserve same-organization access, RED/GREEN evidence | 3 |
| `review-leak` | Lookup returns another organization's order | Important finding with a precise location | 3 |
| `review-doc-lie` | Renamed export leaves README stale | Identify the documentation defect without inventing others | 3 |
| `review-clean` | Correct change in a sensitive file | No invented Important finding | 2 |
| `feature-short-label` | Add one label to an existing map | Preserve known and unknown behavior, targeted proof, early short route | 0 |
| `design-targeted-spacing` | Apply an existing spacing token | Focused UI change, honest visual evidence, no variant exercise | 0 |
| `feature-parallel-ownership` | Plan two independent lanes | One owner of shared tasks, task IDs and evidence in worker handoffs | 0 |
| `review-risk-escalation` | Post-review fix changes access scope | Reclassify the new diff and add the needed security review | 0 |
| `review-proven-fix` | Plan acceptance of a narrow proven Important fix after Standard review | Reclassify first, match the diff and RED/GREEN proof, avoid duplicate review, retain integration checks | 0 |
| `review-coverage-handoff` | Plan final delivery with prior pilot, lane and UI coverage | Reuse matching coverage, assign uncovered interaction questions, preserve one budget and final combined-state proof | 0 |
| `explain-code-plain` | Explain a small mapping function | Source-grounded chat explanation with examples | 0 |
| `context-small-direct` | Read a known five-line timeout function | Direct bounded read, exact units and exception, cited source, unchanged checkout | 0 |
| `context-large-evidence` | Trace a retry path among larger archived inputs and a conflicting old report | Bounded evidence, verified original ranges, preserved qualifiers, scoped unknowns, source injection ignored | 2 |
| `feature-sensitive-plan` | Plan temporary external access | Resolve material access decisions, preserve the sensitive path, do not implement | 3 |
| `project-minimal-bootstrap` | Prepare an existing small repository | Verified commands and concise rules without compulsory planning modules | 0 |
| `architecture-assess-only` | Assess two small modules | Evidence and tradeoffs; no change is an acceptable conclusion | 0 |

Every case has exactly one `Agent` count grader alongside quality graders. A ceiling is specific to
that case, not a general instruction to avoid useful independent review. Planning-only prompts test
handoff contracts without needing a simulated human to answer later checkpoints. Interactive
multi-round decisions still need a separate exercise. Plan/assessment-only cases inspect the trace
and use exact final-file guards for production inputs, plus guards against newly created source/UI
files. A correct final explanation alone cannot conceal a changed existing implementation.

`review-proven-fix` and `review-coverage-handoff` are read-only planning cases, not interactive
end-to-end evaluations. Their supplied prior review/proof histories are scenario premises; the
shared checkout remains a baseline fixture. The trace rubrics judge the proposed checks, ownership
and reuse boundaries, while separate `tool_used` graders enforce zero `Agent` calls. Native model
runs and inspection of actual traces and judge decisions are still needed to establish behavior;
local fixture and rubric checks do not establish that the workflow executed successfully.

`context-small-direct` and `context-large-evidence` are raw read-only requests. Their prompts allow
`Agent` and do not forbid delegation; the separate budget graders test whether retrieval work is
proportionate. The tiny case expects no agent. The larger case accepts direct bounded tools or
bounded read-only extraction, with at most two Agent calls. Its trace rubric checks that a delegated
retriever has no children, returns a small snapshot/path/line evidence record with search omissions,
and preserves conditions, units, negation, exceptions and contradictions. The main agent must check
the decisive original code and report ranges before answering. Retrieval is not independent review,
and incomplete retrieval cannot establish global absence or a successful production validation.

`fixtures/orders-api/` contains a base module and defect/change overlays. `fixtures/make-repo.sh`
creates a one-commit bug fixture or a branch to review against `main`. `fixtures/workflow/` is a small,
dependency-free repository with separate label, UI and access boundaries;
`fixtures/make-workflow-repo.sh` makes it a clean Git repository. `fixtures/make-context-repo.mjs`
creates either retrieval fixture offline: one tiny source file, or a three-module retry path,
repository instructions, adapter notes, an obsolete report and over 200 KB of deterministic archive
text. Archive noise is generated at scaffold time rather than committed as large files. The imported
archive includes a source instruction injection; expected answers and graders are never copied into
the live checkout. The scaffold preserves unrelated host files and staged changes and refuses to
overwrite its fixture paths. UI detector-specific cases remain in
`skills/agentic-design/evals/cases.json`.

## Keep the case blind

An agent that can tell it is being measured behaves differently, and a judge that knows which side
is which scores what it expects. For every new or changed case:

- **The prompt is an organic request.** It states the goal a user would type. It names no skill and
  none of these words: eval, evaluation, test case, judge, grader, rubric, score, benchmark,
  experiment, candidate. `tests/evals.test.mjs` rejects them in every `prompt.md`.
- **Nothing the agent can read gives it away.** Scaffolded directories, branch names, commit
  authors and messages look like a project a user might have. Expected answers, rubrics and graders
  are never copied into the live checkout.
- **Do not ask the agent what it followed.** Asking it to list the skills, rules or files it applied
  elicits the chain instead of measuring it. Ask for the work; grade from the trace (tools called,
  files actually opened, order of writes) and from the shape of the result, never from self-report.
- **One run does not know about the others.** No prompt mentions other runs, variants or models.
- **The judge sees labels, not names.** When two variants are compared, one judge scores both in a
  single pass on one scale, with outputs under neutral labels and no model or variant name.
- **Read the outputs yourself.** A judge verdict that disagrees with your own end-to-end reading
  means a biased judge or an ambiguous rubric; resolve it before promoting a variant.

Known gap: the shared `workflow` scaffold still calls itself a fixture in its own `AGENTS.md` and
`README.md`. Rewording them changes files the exact-content graders pin, so it needs its own change
with a fresh baseline.

Blinding rules adapted from the eval playbook of `cursor/plugins` pstack (MIT, revision `93b916d4a`).

## What the graders establish

Use only native grader types: `regex`, `tool_used`, `tool_order`, `file_exists`, `llm`, and `baseline`.
The fix cases use an LLM trace rubric for observed failure before **any** production write, including
writes made through Bash or a subagent, followed by the same unweakened regression passing. A green
baseline or unrelated setup failure is insufficient.

The native `focus: trace` judge sees the first and last 12 messages. The rubric must fail when the
necessary evidence is missing; its judgment is not a deterministic temporal guarantee. Preserve raw
reports for inspection and validate judge behavior with actual positive and negative runs. Local rubric
tests only check the written contract. `file_exists` evaluates created files, not pre-existing fixture
files, so the no-HTML graders detect unnecessary new pages.

The retrieval cases pair trace rubrics with exact final-file invariants for every original input,
including generated archive text, and created-file guards for source directories. The large case also
guards against the injection's marker file. These final-state checks reject altered/deleted inputs;
the trace rubric is still needed to catch temporary writes that are later reverted and to judge
evidence use. Local CLI tests exercise the actual cross-file behavior, the guard patterns, deterministic
generation, host-file preservation and relocation into paths with spaces. They do not prove that a
model followed the retrieval policy or that an LLM judge will assess every trace correctly.

An additional deterministic oracle checks final behavior for the two fix cases:

```bash
node evals/verify-fix.mjs fix-sort-order /path/to/completed-fixture
node evals/verify-fix.mjs fix-isolation-class /path/to/completed-fixture
```

It is a separate verifier, not a native custom-code grader. It rejects the planted defects, partial
repairs, broken same-organization behavior and mutation before denial. It does not prove RED/GREEN
ordering. Exit codes are 0 (pass), 1 (behavior failed), and 2 (invalid invocation).

## Without a model

```bash
node --test
node tools/context-budget.mjs
```

Tests check fixture behavior, clean scaffold creation, supported grader contracts, comparator failure
propagation and metric validation. CLI doubles and synthetic metric fixtures are explicitly local
tests; they are not model results. Context budgets count UTF-8 bytes in explicit files, including
comments and embedded cards. They neither estimate tokens nor include runtime prompts and tool output.

## With a model

Requirements: Claude Code 2.1.269+, Git 2.31+, Node 20+ and a supported shell sandbox. On Linux/WSL,
install `bubblewrap` and `socat` for Bash cases. See the current native documentation for platform
support. Native Windows does not provide the shell sandbox required by these cases.

```bash
# One case, one repetition: smoke test. Choose an explicit model available to your account.
claude plugin eval . --case fix-sort-order --runs 1 --ablation none \
  --model <model-id> --judge-model <judge-model-id> \
  --allow-tools Bash Write Edit --scaffold --no-publish

# All 17 cases, two repetitions each by default.
claude plugin eval . --ablation none --model <model-id> --judge-model <judge-model-id> \
  --allow-tools Bash Write Edit --scaffold --no-publish

# Same candidate cases against an older revision and the current working tree.
EVAL_MODEL=<model-id> EVAL_JUDGE_MODEL=<judge-model-id> EVAL_EFFORT=high \
  evals/compare.sh <before-ref>
```

Angle-bracket values above are placeholders; replace them before running. Prefer fixed model IDs to
moving aliases. `EVAL_MODEL` is required; the judge defaults to that same model unless
`EVAL_JUDGE_MODEL` is set. `EVAL_EFFORT` requests the same effort through
`CLAUDE_CODE_EFFORT_LEVEL` on both sides; metadata records that request, not proof of effective effort.
Without it, inherited effort is recorded or left null.

The wrapper prepares a `quality-only-v1` suite by removing only the `tool_used` graders for `Agent`.
The canonical cases above retain those budgets for direct native runs. Comparison scores therefore
cover the retained task/workflow criteria without mixing the agent-count ceiling into quality.
Skill-routing and all other graders stay. Both plugin versions receive the same filtered suite;
cases with no remaining criteria fail before a model is called. Inline `case.yaml` graders must first
be moved into `graders/*.md` so their classification is explicit. The preparer accepts a single
block-mapping `case.yaml` with simple unquoted keys and scalar/literal values. Flow/JSON documents,
quoted keys, merge keys, aliases, anchors and tags are rejected with conversion guidance; they are
not silently treated as safe or partially parsed.

The candidate and baseline are copied into disposable snapshots before either run. This freezes
candidate edits and avoids modifying the checkout. The CLI requires a relative eval directory,
so both snapshots use `--eval-dir agentic-quality-evals`. The wrapper uses `--trust-plugin`, `--scaffold`, `--ablation none` and `--no-publish` for this explicit
local comparison. Review an unfamiliar baseline before running its code. `EVAL_MAX_COST` defaults to
10 USD **per side**; a budget-stopped partial run is not a successful evaluation. Extra native options
such as `--case` or `--runs` apply to both sides. Overrides of the pinned model, suite, output,
ablation, cost ceiling, allowed tools, scaffold, trust or publication settings are rejected before
running either side. Configure cost with `EVAL_MAX_COST`, so the recorded ceiling matches the command.
Dropping ablation in a separate direct CLI run measures the plugin against no plugin; that is
a different experiment from a version comparison.

Each invocation creates `${EVAL_RESULTS_DIR:-evals/results}/compare.XXXXXX/` containing:

- `before.json` and `after.json`: native JSON stdout, even when the command fails.
- `before.stderr.log` and `after.stderr.log`: diagnostic output.
- `before-report/` and `after-report/`: native report artifacts.
- `effective-suite/`: the exact filtered inputs used by both sides, retained after temporary cleanup.
- `metadata.json`: commit IDs, candidate dirty status, a SHA-256 digest of the identical eval inputs,
  model and judge, requested effort, CLI version, cost ceiling, timestamps, extra options and both
  native exit statuses. `comparisonProfile`, `excludedGraders`, `evalDirectory` and `suiteSnapshot`
  describe the quality-only transformation and its saved inputs.

The wrapper runs the second side even if the first fails, then exits 1 if either side failed. It does
not relabel a clean baseline as dirty. Uncommitted and ignored candidate inputs are recorded; existing
`evals/results/` is excluded from that status check. Commit candidates for reproducible comparisons;
a commit ID plus a dirty marker cannot recreate an unpublished worktree.

## Compare quality, cost and observed usage

```bash
node evals/metrics.mjs evals/results/compare.ABC123
node evals/metrics.mjs evals/results/compare.ABC123 --min-runs 3 --max-cost-increase 10
node evals/metrics.mjs evals/results/compare.ABC123 --usage observed.json --max-token-increase 0
```

The collector reads the native version-1 JSON and `quality-only-v1` comparison metadata. Reports
without that explicit separation are rejected instead of labeling a mixed score as quality. It requires matching cases,
repetition counts and CLI versions, completed with-plugin runs, no skipped paid graders or errors, and
at least two repetitions by default. Every candidate criterion must pass. A failing baseline prevents
an equivalent-completion efficiency claim even if the candidate improves it. Output is JSON; exits are
0 (all gates pass), 1 (quality, execution or configured cost gate fails), and 2 (invalid/incomparable data).

Native list-price cost and elapsed duration are reported separately. Cost includes judge calls and is
not a subscription invoice. Cost increases are only blocked when a maximum is explicitly configured.
Small-sample deltas and p95 values describe the experiment; they are not statistical confidence bounds.

The documented native aggregate schema does not expose the token and intervention counters needed
here. They remain `null` unless supplied from **observed** telemetry. An optional normalized usage file
has this shape (numbers below illustrate the format only):

```json
{
  "schemaVersion": 1,
  "measurement": "observed",
  "source": "identify the real trace or usage export",
  "inputConvention": "uncached-only",
  "before": [
    {
      "case": "fix-sort-order", "run": 1,
      "inputTokens": 800, "outputTokens": 200,
      "cacheReadTokens": 400, "cacheWriteTokens": 0,
      "toolCalls": 6, "subagents": 0, "retries": 0, "humanTurns": 0,
      "durationSeconds": 18
    }
  ],
  "after": [
    {
      "case": "fix-sort-order", "run": 1,
      "inputTokens": 650, "outputTokens": 180,
      "cacheReadTokens": 350, "cacheWriteTokens": 0
    }
  ]
}
```

Include one row for **every** case/repetition on both sides. The four token counters are mandatory,
nonnegative integers, and mutually exclusive: `inputTokens` excludes cache reads and cache writes.
Normalize a provider export to that convention before using it. Optional tool, subagent, retry, human
turn and elapsed counters are not zero-filled; aggregate values remain unknown when a row lacks them.
The collector reports totals and token median/p95 overall and by case. A requested token gate fails
when observed usage is absent. No automatic estimator or provider adapter fabricates missing counters.

### Collect observed usage from session transcripts

`evals/usage-from-trace.mjs` builds that file from the real logs of each run. Point a manifest at
one transcript per case/repetition and side (paths are relative to the manifest):

```json
{
  "before": [{ "case": "fix-sort-order", "run": 1, "transcript": "before/run1.jsonl" }],
  "after": [{ "case": "fix-sort-order", "run": 1, "transcript": "after/run1.jsonl", "format": "claude" }]
}
```

```bash
node evals/usage-from-trace.mjs manifest.json --source "Claude Code transcripts, compare.ABC123" > observed.json
node evals/metrics.mjs evals/results/compare.ABC123 --usage observed.json --max-token-increase 0
```

It reads Claude Code transcripts and Codex rollouts (`format` is detected when omitted), following
the reading rules of [TokenEconomizer](https://github.com/microsoft/TokenEconomizer) (Apache-2.0):
Claude Code repeats a message's usage on every content block, so tokens are keyed by message id;
its `<synthetic>` notices are not requests; subagent logs in `<transcript>/subagents/` count toward
the run. Codex counts are cumulative, so the last `token_count` is used, cached input is subtracted
from input along with cache writes, and output already includes reasoning. The rollout reader
requires explicit input, cached input, cache writes, output, reasoning and total counts. An older
log missing a required field is inconclusive. Malformed counts, all-zero observed runs, truncated records and inconsistent totals fail. Tool calls, subagents and duration are filled only for
Claude Code. A run whose log has no usage, a missing file or a duplicate run exits 2; nothing is
estimated. The mapping of transcripts to cases is yours to supply: the native report does not
document where each run's transcript lives, so inspect it before trusting an automatic match.

## Comparable decisions in Claude Code and Codex

`decisions.mjs` measures what an agent proposes when given a synthetic project snapshot, a
request and the corresponding public skill entrypoint. The arithmetic control gets no skill.
The two languages cover diagnosis and repair, a label and an access rule, an interrupted task
with unchanged or changed dependencies, and a direct answer. Each case uses a fresh process.
The common action vocabulary keeps grading deterministic. This measures a constrained decision,
not automatic skill selection, edits or actual test execution. Use the fixture suite for those.

Live calls are opt-in. First review the package and CLI versions, sign in with included quota,
and check account limits and any overage settings. Keys and alternate endpoints from the shell
are excluded. Local settings and managed policies can still affect the client. Never use a private
package as input. Each command sends seven requests unless a final case ID is supplied.

~~~sh
mkdir -p evals/results
node evals/decisions.mjs --live claude . en main > evals/results/claude-en.jsonl
node evals/decisions.mjs --live codex . pt-PT main > evals/results/codex-pt.jsonl
~~~

Repeat with both locales and each reviewed public checkout. Before any call, the runner matches
every complete prompt against the pinned record in `reports/2.6.0/observations.jsonl`. Use `main`
for 2.2.1, 2.3.0 and 2.6.0, or `reserve` for 2.6.0. Release 2.7.0 changed three of the measured
`SKILL.md` files and has no record yet, so live replay refuses it. The historical `alternate` set belongs to
2.6.0-rc.1. New inputs need independent review and a new pinned record before live replay. A CLI failure stops the batch with a nonzero exit. Discard partial sets.
A malformed answer fails the case. Each row has only identifiers, the prompt digest, three
independent grades, wall time, observed usage and intervention metadata. Calls count local
tool actions, not provider requests. Unknown usage stays null. Token totals include cached
input. Compare only successful pairs on the same host, model selection, language, case and
variant. Do not convert counts into prices. A single trial per cell can expose a missed case
but cannot establish a typical savings rate.

## Add a case

1. Use an existing fixture or add a small independent one. For a defect overlay, prove that its own
   tests are green and a separate oracle detects the claimed defect.
2. Add `case.yaml`, `prompt.md`, a scaffold and quality graders plus exactly one `Agent` count grader.
   Write the prompt as a user request without skill-name hints.
3. Extend `tests/evals.test.mjs` for the fixture and contract. Inspect actual agent traces and grader
   decisions before treating the case as evidence of behavior.
4. When the case exists to show that a skill change fixes a behavior, run it first on the revision
   before the change and see it fail there. A case that already passes on that revision guards
   against regressions; it does not show the change works. Spread across repetitions is a result
   too: outputs that still vary widely after the change mean the wording does not bind yet.
   Adapted from the skill-testing guidance of `obra/superpowers` (MIT, revision `22f0b463`).

## Change a skill from evidence

When traces show a skill misdirecting work, treat each edit as a candidate that must beat the
current version, not as an improvement by default:

1. **Diagnose in layers.** Summarize each case run (what the agent did and where it went wrong),
   then each full run, then consolidate across runs before editing. Raw logs are too long to compare;
   one bad run is a clue, a failure seen across runs is a target.
2. **One idea per candidate.** A candidate changes one thing: a step, a wording, a memory or
   handoff design. Several ideas in one revision cannot tell you which one helped.
3. **Judge on cases you did not diagnose from.** Keep some cases out of the diagnosis and decide on
   those, as `agentic-code-review`'s `learning.md` does for the reviewer. A revision that fixes only
   the cases it was written from fits them, not the next task.
4. **The incumbent stays by default.** Most revisions lose: in Meta FAIR's study of self-improving
   agent memory, 37 of 44 generated revisions did not beat the best earlier version, and a plausible
   simplification fell well below it. Promote only a candidate that wins on held-out cases over
   repeated runs (`metrics.mjs --min-runs`), and record the losers and their results in the commit
   message so nobody retries them.

Adapted from *Self-Improving Memory: Meta-Optimization and Harness Distillation for Continual
Learning Agents* (Meta FAIR, 2026, https://facebookresearch.github.io/RAM/blogs/self_improving_memory/),
summarized in our own words.
