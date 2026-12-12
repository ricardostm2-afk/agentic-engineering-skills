# Risk levels (step 1)

Adapted from https://claude.dev/blog/solving-code-review-at-anthropic/ (risk-based approval): review
effort follows what the change can break, and the change decides it.

## Who classifies and when

**The diff defines level**, not the author's label. Read project `REVIEW.md` and always-high
paths first. You classify before round 1 and **every post-review diff before any exception**,
including metadata, proven fixes, acceptance tests and rebase/conflict changes. Add only newly
required lenses on the new diff; no exception waives them or silently extends round/agent limits
(`panel-and-rounds.md` §9). Lenses report “Level: <file:line> — <why>”; you decide.

Feature track is a starting point, not a review floor. A Standard short route may be Quick if
the actual diff qualifies; higher risk gets its correct depth without repeating completed planning.
State the chosen review level and reason. Project level names/commands override defaults.

## Levels

| Level | When (from diff) | Lenses | Confirmation | Rounds |
|---|---|---|---|---|
| Quick | docs and text outside high paths; ~50-line fix in one file and its test; additive behind a disabled flag | none: author's applicable proof (red → green for behavior; relevant existing check otherwise). Explicitly requested: correctness | — | 1 (only if requested) |
| Standard | normal product code | correctness, spec (with written intent), standards in one reviewer (`panel-and-rounds.md` §3) | actual proof; establish RED before fixing | 1 |
| Complete | any always-high path (below) | those three plus security, in two reviewers (`panel-and-rounds.md` §3) | same; conditional verifier under §6 | 2 |

- **Hooks, CI and installers** (including packaging/automatic updates) are never Quick. They
  raise **lenses, not rounds**: add security; confirmation follows panel §6, without an automatic verifier;
  retain the level's round limit.
- Same-area `type: escaped` lesson or confirmed escaped case in the last 30 days raises one level,
  at most Complete (`learning.md`). `type: repeated` alone does not.
- Lower only when the diff no longer touches what raised risk; never below required paths.
  Relax path policy only with clean-case evidence and no recent escaped defects; rising reverts
  or escaped classes tighten it. A cost target is not evidence to lower risk.

## Three scales

Three scales use similar names to measure different things. This table is the only mapping location.

| Scale | Measures | Values | Who decides | Written as |
|---|---|---|---|---|
| review level | what the diff can break | Quick, Standard, Complete | review orchestrator, using this page | “Review level:” in reviewer brief; `<level>` in report first line and `Review:` line |
| feature track | request risk before code exists | Standard, Complete (Fix goes to `agentic-fix`; Too big is split first) | step 0 of `agentic-feature` | a line to the human; review uses it as a starting point, then classifies the diff |
| agent level | what the writer still must decide or discover | short, well-defined, complex | `<agentic-implement>/references/task-routing.md` | `level:` in writer brief, read by launchers |

- Other `REVIEW.md` level names map 1:1 in order (for example Quick, Normal, Deep); `REVIEW.md`
  states which is which.
- Agent level does not convert to review level: a well-defined task in a sensitive zone has Complete review.
- In a brief, “level” alone means agent level; review level always includes “review”.

## Always-high paths

Those in `REVIEW.md` and `risk: high` areas of `.agentic/areas.json`, if present. Otherwise defaults:
- authentication, session, roles and permissions (wherever decided);
- isolation between customers or organizations (multi-tenant);
- money: pricing, billing, payments, taxes;
- database migrations and schema; deleting or transforming data;
- personal and sensitive data, logs and error messages that may carry them;
- secrets, keys and edge security configuration (headers, CSP, CORS);
- external integrations that send or charge (email, SMS, payments);
- hooks, CI and installers (with their own rule above).

System prompts, agent instructions and the reviewer itself (`REVIEW.md`, brief) are Standard,
with the standards lens reading what the change made false; changing the reviewer also requires
running evaluation cases (`learning.md`).

## People

- **Agent approval never counts as human approval.** Requesters own the result and read risk,
  undo and proof; this skill supplies evidence, not approval.
- **Approval applies to a SHA.** New commits need classification before the panel §9 exceptions.
- Human counts/code owners/branch protection belong to project policy. With one human, retain
  Complete's required lenses and evidence, but do not invent a second approver or repeat “I approve”
  beyond existing requirements for deployment/irreversible actions.
- Challenging an approved approach is “Direction”, not a defect or a new scope authorization.
