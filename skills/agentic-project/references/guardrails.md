# Guardrails for unattended sessions

Adapted from https://claude.dev/blog/rethinking-claude-code-best-practices/ (2026-12-16),
summarized in our own words. When nobody watches a session, a rule written in prose is still up to
the model. What must hold moves into the setup: permission rules, a sandbox, a check the session
has to pass, and CI. Select this module for long or cloud sessions, a repo with irreversible
commands (deploy, publish, delete, merge), or when guardrails are requested. A small interactive
repo does not need it.

## 1. Sort every hard rule

List the hard rules (never, always, must, don't) in the instructions, scripts, CI and README. Ask
of each: **if an agent gets this wrong once, can it be taken back?**

| Answer | Where the rule lives |
|---|---|
| Reversible (wrong code, a bad edit) | Judgment, caught by tests and review. Prose only if needed |
| Irreversible (lost uncommitted work, a secret read into the transcript, a merge, a deploy) | Deny rule, and the sandbox for what commands reach |
| Machine-checkable outcome (format, a forbidden import, a protected file unchanged) | Lint, test or CI check (`<agentic-code-review>/references/encode-corrections.md`) |
| Must run before the agent may stop | Done gate (§3) |

Keep one plain sentence for each enforced rule in `AGENTS.md`, with its reason: some hosts and
threads read the instructions but not the settings file. Drop capitals and "IMPORTANT": current
models apply emphasised rules too widely.

## 2. Deny rules and sandbox (Claude Code)

- Team rules go in the repo's `.claude/settings.json` under `permissions.deny`; personal ones such
  as `Read(~/.ssh/**)` and `Read(~/.aws/**)` go in the user's own settings, never in the repo. A deny
  match is checked before auto mode's classifier, so it holds even when the classifier would allow.
- Find candidates without running them: irreversible commands in scripts, CI and README, and
  ignored secret files (`git ls-files --others --ignored --exclude-standard --directory`). Typical
  entries: `Read(/.env)` and each other env file by name, `Bash(git * --hard*)`,
  `Bash(git checkout -- *)`, `Bash(git clean *)`, `Bash(git stash drop *)`, `Bash(gh pr merge *)`.
- Know the limits. A `Bash(...)` rule matches command text only: `git checkout .`, `sh -c` wrappers,
  scripts and `grep -r` get past it. `Read(/.env)` covers the root file only. What a command's
  dependencies do is outside the rule; the sandbox (`/sandbox`) limits what commands read, write and
  reach, but it is not a security boundary and a cloned repo's settings can loosen it.
- A permission file changes every collaborator's session: show the diff and apply only with
  explicit authorization. Never weaken an existing rule to make setup pass. Prove a rule by starting
  a new session and reading `/permissions`.
- Cloud sessions start from a fresh clone without local keys or `.env`; user settings stay on the
  laptop. Project threads may not load the repo's deny rules or hooks at all, so CI is the only layer
  that holds everywhere.

## 3. Done gate

- **One check script** (for example `scripts/check.sh`): every check needed before a pull request,
  runnable from a fresh clone without a screen, starting services only when needed. It runs every
  check, lists each failure and exits non-zero on any. Aim for about two minutes; slower suites stay
  in CI. Reuse the project's existing command when one already does this.
- **Optional Stop hook** that runs it, so the session cannot finish red. Exit codes decide: `0`
  lets the agent stop; `2` sends stderr back and the agent keeps working; any other code counts as a
  broken hook and the agent finishes without retrying. So map a failing check to `2` and write its
  output to stderr (`bash scripts/check.sh >&2 || { echo "Checks failed" >&2; exit 2; }`).
- Hooks run outside the sandbox on a local machine: guard the hook to cloud sessions
  (`[ "$CLAUDE_CODE_REMOTE" = "true" ] || exit 0`) unless the user wants it locally. Give up after
  three tries and say so, or a check that never passes blocks forever; a hook that gave up let red
  code through, so CI and review still decide the merge. Hooks are cancelled after about ten minutes.
- **Prove it** in a temporary clone: the hook exits `2` with a seeded failure and `0` once restored.
- Read green as "the required run started and passed", not "nothing failed". A workflow file CI
  cannot parse starts no job and may show no check on the pull request. Lint a changed workflow with
  the CI's own linter (`actionlint` for GitHub Actions).
- Protect what decides "passing": the check script, hook, acceptance tests, CI workflows and
  `.claude/` belong in `CODEOWNERS`, or their diff is read before merge. An agent that can edit its
  own gate can make it green.

## Done when

Each hard rule has a named home; any new deny rule, hook or check script was authorized, shown
as a diff and proven (`/permissions` read, hook seen at `2` then `0`); `AGENTS.md` names the check
command and keeps one sentence per enforced rule.
