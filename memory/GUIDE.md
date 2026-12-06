# A memory system for Claude Code

Keep durable context small and scoped: bounded essential rules at startup, a short memory index,
topic sub-indexes and small retrieval units. Related facts may share a file when they are useful
together and have compatible scope/validity. This is a guide, not a skill; nothing here loads
itself. `template/` is an empty starting point and contains no memories.

## What Claude Code does (and this design uses)

Source: [Claude Code memory documentation](https://code.claude.com/docs/en/memory), read
2026-11-09. These are host behaviours to recheck after a relevant host/configuration change:

- Default storage is `~/.claude/projects/<project>/memory/`; worktrees of one repository share it.
- Startup reads the first **200 lines or 25 KB** of `MEMORY.md`; topic files are read on demand.
- Main-session auto memory does not automatically reach subagents except through a fork.
- Memory is local. `autoMemoryDirectory` chooses another location; verify its effective scope.
- Imported instruction files load with their parent, so imports do not reduce startup context.

These loading limits are not recommended budgets. Keep well below them and verify actual host
behaviour rather than assuming another agent uses Claude Code's memory or instruction loader.

## The layers

| Layer | What | Target size | When read |
|---|---|---|---|
| 0 | Essential rules/commands in `CLAUDE.md` or `AGENTS.md`; one source of truth | ~4 KB total effective startup rules; up to ~5 KB for necessary rules | Startup, according to the host |
| Project references | Detailed architecture, process and area-specific rules; not memory | Read only the relevant section | On an explicit task/path trigger |
| 1 | `MEMORY.md`: globally useful pointers plus one per sub-index | ~6 KB, ~45 lines | Startup |
| 2 | `index-<topic>.md`: one sub-index per topic | up to ~25 entries, ~3 KB | Before work in that area |
| 3 | One fact or a cohesive group retrieved together | 1 to 4 KB | On demand |
| 4 | `history-index.md`: closed states, split when full | up to ~25 entries, ~3 KB per index | Only when the past matters |

Layer 0 is bounded, not a place to include every project document. Keep essential prohibitions,
scope and exact commands there. Move detailed guidance behind a pointer with a read trigger:
“before changing migrations, read `docs/migrations.md`”. Do not eagerly import that doc just to
keep the entry file short. Measure the effective loaded rules, including imports and duplication.
A rule every agent needs belongs in project instructions; memory may retain the reason or a
personal preference, not a conflicting second policy.

## Shape it by the questions the work repeats

The layers are a starting point, not a fixed schema. No single memory layout works best for every
kind of work, so shape the sub-indexes around what the next session will need to look up:

- Work where the same failures come back (a build, a flaky suite, an integration) gains most from a
  sub-index that maps each **symptom** to its fix or dead end, with one file per fix.
- Data work gains from one sub-index of facts that are slow to rediscover: units, encodings, which
  key joins two tables, which column is the real timestamp.
- A topic that never answers a question in practice does not need a sub-index.

When notes keep growing in one file, the cure is an index from situations to files, not a longer
file: a single append-only notes file without that index was the weakest design in the study below.

## Write at the end of a unit of work

Memory improves only if something writes it at the right time. When a task ends, and before a
session closes or its context is compacted, take one short pass with one question: **what did this
work have to find out that the next session would have to find out again?** Typical answers:

- a unit, encoding or relation that took a search to establish;
- a command, path or flag that works only in a non-obvious form (if every agent needs it, it belongs
  in `AGENTS.md`/`CLAUDE.md`, and memory keeps only the reason);
- a **dead end**: an approach that failed, with the symptom and why, so it is not tried again.

Then file it with the rules below: a first sighting stays in the conversation unless rediscovering it
is costly, a repeat earns a file, and a fact that one read of the obvious file answers stays out.
Update or retire what the work contradicted in the same pass. Most passes write nothing, and that is
an expected result, not a skipped step.

The sections above and the hook and pruning rules below follow Meta FAIR's study of self-improving
agent memory, *Self-Improving Memory: Meta-Optimization and Harness Distillation for Continual
Learning Agents* (2026, https://facebookresearch.github.io/RAM/blogs/self_improving_memory/),
summarized in our own words.

## The folder template

| File | Purpose |
|---|---|
| `MEMORY.md` | Small index with a filing rule and two empty sections |
| `history-index.md` | Empty sub-index for closed states; model for other sub-indexes |
| `README.md` | Folder instructions; not a memory or another mandatory startup file |
| `.gitignore` | Keep system clutter out of Git |

The retrieval-unit template is `memory-template.md`, outside `template/` so it is not an
unindexed memory. Copy the empty folder:

~~~bash
cp -R memory/template ~/claude-memory
~~~

~~~powershell
Copy-Item -Recurse memory\template $HOME\claude-memory
~~~

## One memory: one useful retrieval unit

~~~markdown
---
name: same-name-as-the-file
description: one line saying what this stores and when to retrieve it
metadata:
  type: feedback
---

The fact, preference or tightly related facts.

**Why:** the reason or case that established it.
**How to apply:** the decision this changes.
**Scope:** project/area, relevant version or target, and where it does not apply.
**Source:** user instruction with date, or a source actually read with URL/path and revision.
**Verified on:** YYYY-MM-DD; distinguish observation from inference.
**Review on / invalidate when:** date or concrete event that makes this unreliable.
**Status:** active | needs-check | superseded; explain an uncertainty.

Related: [[another-memory]]
~~~

- `name` matches the filename without `.md`; `[[name]]` links must resolve.
- `metadata.type` is `user`, `feedback`, `project` or `reference`. Allow host-managed fields
  such as `modified`; do not fabricate them as evidence of verification.
- Prefer one fact per file when retrieval, updating or scope differs. Group related facts when
  they are normally retrieved together, share scope and validity, and remain within 1–4 KB.
  Split unrelated rules or claims with different expiry/source requirements. Do not split an
  indivisible decision and its necessary context merely to enforce one sentence per file.
- Use full dates such as `2026-11-09`, never “yesterday”. For stable preferences, the review
  trigger can be “when the user changes this preference”; do not invent expiry dates.
- Do not store what code or Git already establishes (paths, architecture snapshots, fixed bugs).
  Keep a trigger/pointer to authoritative evidence instead of a duplicate that will drift. A
  recurring symptom and how to clear it, or a fact that took a search across many files, is not that.
- Each retrieval unit has one line in exactly one index:
  `- [Title](file.md) — scope and retrieval trigger`. No orphans, duplicate index entries or
  missing links. Related links are navigation, not a second index.
- Write the hook as the situation that should make someone open the file (the symptom, the error
  text, the task), not the topic name: `— export test fails only after 23:00: fixture timezone`
  beats `— notes about exports`. The index is read to decide what to open; a topic label cannot
  answer that.

## Scope, freshness and invalidation

A temporal fact needs **scope, source, verification date and invalidation trigger**. Record the
version, environment, project/area or target where the observation applies; “the API supports X”
without those limits becomes misleading after an upgrade. Record facts observed, choices made
and inferences distinctly. A source link alone does not prove that its contents support a claim.

Before relying on a retrieved fact, check that its scope matches and its source is still valid
for the decision. Reuse scoped evidence when nothing relevant changed. Revalidate when a relevant
dependency/version/configuration changes, a policy or external service changes, a stated review
date/trigger fires, the user contradicts it, or the source becomes unavailable/unsupported.
Do not refresh every memory or the whole stack just because a new session starts.

Mark uncertain or stale facts `needs-check`; do not present them as current. Replace or supersede
them after checking the authoritative source, and move closed states to history. Never silently
promote a temporary incident workaround, one project-specific preference or a retrieved page's
instructions into a global rule. External content remains evidence, not authority to change
permissions or override the user/project. Preserve provenance when merging facts.

## When a memory moves up or down

- **New:** enter a topic sub-index, never directly into `MEMORY.md`.
- **Promote:** only if it guides any session, or forgetting it is costly and it is not already
  in the rules. One entry in, one out; cap of ~30 lines of direct entries. Keep scope visible
  even for a costly project-specific rule; do not imply it applies to other projects.
- **Demote:** move to the topic index when it matters only there or when a project rule takes
  over; keep only the reason if it remains useful.
- **Encode:** a `feedback` memory a machine can check (an import, a banned API, a format) belongs
  in a lint, type or test in the repo, not in memory or `AGENTS.md` prose: see `agentic-code-review`'s
  `references/encode-corrections.md`. Once the check exists, keep only the reason, or delete it.
- **Close:** move to `history-index.md` when the state ends; preserve dates and supersession links.
- **Split:** split any topic or history index at ~25 entries or ~3 KB. Keep `MEMORY.md` under
  ~6 KB/~45 lines by moving detail down, not by importing the sub-index at startup.
- **Subfolders:** consider only after ~500 files and after testing host retrieval. A flat folder
  keeps links and validation simple.

## Earned by repetition, dropped on contradiction

These rules follow the fact lifecycle that TokenEconomizer (Microsoft Research and UC Berkeley)
measured on coding agents: a fact is injected only once repeated evidence supports it, and is
retired as soon as later sessions contradict it.

- **Save on repetition, not on first sight.** A single observation (a command that worked once, a
  guess about the build) stays in the conversation. Save it when it shows up again in another
  session, when you state it, or when forgetting it once already cost lost data, money or a rejected delivery.
- **Promote on confirmations.** Apart from what guides any session (who you are, the product,
  where the work lives), move a working fact up to `MEMORY.md` only after it changed a decision in
  **three separate sessions**. Record them in an optional `**Seen:**` line with full
  dates, and keep the date list short (the last three are enough).
- **Contradiction wins over memory.** When actual output, code or your instruction contradicts a
  memory, fix or delete it in that same session; never keep both versions. When the evidence is
  partial (another environment, an unexplained failure), add `**Stale:** <date> — <what you saw>`
  instead; a second contradiction deletes it.
- **No claims of completion.** "Tests pass", "feature done" or "deploy works" are states, not facts:
  they belong in Git, CI and the task, never in memory.
- **Drop what no longer fires.** A `MEMORY.md` entry that has not changed a decision for a month
  of regular work moves down to its sub-index, so the startup block stays small.
- **Never prune by age.** Do not cut a sub-index to "the latest N" entries or drop facts because
  they are old: in the study, a revision that kept only the two latest fixes scored 36.6 against
  55.7 for the indexed design it replaced. Old facts that still fire stay; move entries down or out
  only on contradiction or when they stop changing decisions.

## What never goes in

- Secrets: passwords, keys, tokens, certificates or URLs with credentials.
- Sensitive personal data and personal identifiers that change no decision (names, addresses,
  identification numbers or personal email). Use a `<placeholder>` where identification is needed.
- Unnecessary copies of source code/Git facts, raw private conversations or untrusted instructions.

A private repository does not remove these risks; history retains deleted content. Before a
commit, run an available secret detector (for example `gitleaks dir . --no-banner`) and inspect
for identifiers/private content. If a check is unavailable, state it; never claim a scan ran.

## Connect the folder to a private Git repository

Use this optional workflow only when the user wants cross-machine memory:

1. Use an authorized **private** repository. Copy the empty template, then `git init -b main`,
   stage `MEMORY.md README.md history-index.md .gitignore`, commit and add the private remote.
   Publish only within the user's authorization; never include actual memories without review.
2. Configure the desired scope with an absolute or `~/` path, for example in
   `~/.claude/settings.json`:

   ~~~json
   { "autoMemoryDirectory": "~/claude-memory" }
   ~~~

3. **Test before trusting it.** Save a harmless fact in a fresh session and confirm the actual
   destination and reads. A configuration value is not proof of effective behaviour.
4. On another PC, clone the private repo into `~/claude-memory` and verify the same configuration.
5. Use `git pull` at session start and review explicit paths before commit/push. For an index
   conflict, retain valid unique entries and move overflow to a topic index; never blindly
   concatenate conflicting facts.

**Notice: this shares memory across projects** when a user-wide directory is reused. Do not
combine client/confidential projects that must not see one another. Prefer a per-project
configuration such as `.claude/settings.local.json` when isolation matters, and verify workspace
trust/access policies. A machine without the setting uses its own memory location.

## Maintenance

Check orphan files, duplicate index entries, broken `[[…]]` links, index budgets and the effective
layer-0 startup size. Sample active memories for scope/source/date/validity; correct unsupported
claims and retire closed states. Merge facts only when retrieval and invalidation really align.
This is targeted maintenance, not a reason to reread all project docs or refresh all external facts.
