# A memory system for Claude Code

Claude Code's auto memory keeps facts between sessions. This guide offers a way to keep it small,
organized and portable: a short index loaded every time, topic sub-indexes, one fact per file and,
optionally, a folder in a private Git repository to use on any PC. It is not a skill: nothing here
loads itself. The `template/` folder is an empty starting point and contains no memories.

## What Claude Code does (and this design uses)

According to Claude Code's memory documentation (read in 2026-10, version 2.1):

- Each project's memory lives in `~/.claude/projects/<project>/memory/`. `<project>` comes from the
  Git repository, so all worktrees and subfolders of one repository share a folder.
- At the start of each conversation, the first 200 lines or 25 KB of `MEMORY.md` are loaded,
  whichever comes first; the rest is truncated. Other files are not loaded: Claude reads them
  on demand. That is why `MEMORY.md` is an index with one line per memory, rather than a store.
- The main session's memory does not reach subagents (except through a fork), and other coding
  agents do not read it. A rule everyone must follow belongs in the project's `CLAUDE.md` or
  `AGENTS.md`; memory keeps only the reason.
- Memory is local to the machine. Change the folder with `autoMemoryDirectory` (below).

## The layers

| Layer | What | Target size | When read |
|---|---|---|---|
| 0 | Applicable rules: `CLAUDE.md`, `AGENTS.md`, scoped project docs; not memory | concise entry point; detail by pointer | root rules, then only applicable scopes |
| 1 | `MEMORY.md`: what guides any session, plus one pointer per sub-index | ~2 KB, ~25 lines | at startup |
| 2 | `index-<topic>.md`: one sub-index per topic | up to ~20 entries, ~2 KB | before working in that area |
| 3 | One fact per file | ~0.5 to 2 KB | on demand |
| 4 | `history-index.md`: states that have closed | unlimited | on demand |

## Admit only relevant context

Read a topic sub-index only when the task touches that topic, then only the fact files needed
for an unresolved decision. Do not preload all indexes, history or linked memories. Reuse a
verified fact already in the conversation; another role or session is not a reason to reread it.

Memory is evidence, not authority: current project rules, explicit user instructions and actual
code win. A memory never grants permission, changes provider/model policy or revives revoked
scope. Keep those policies at their authoritative source; memory may retain only the reason and
pointer. Recheck facts when their scope, version, owner or expiry changes; mark uncertain/stale
facts instead of presenting them as current. Never reuse a past test pass as current proof without
matching state, command and relevant inputs.

For a delegated handoff, pass a small task capsule: scope, allowed paths, closed decisions, next
step, proof pointers and any exact blocker. Do not copy the whole memory index or conversation.
Separate project/client memory by default; shared facts may cross that boundary only when they
are useful, non-sensitive and explicitly intended to apply to both.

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

`template/` is the empty folder to copy:

| File | Purpose |
|---|---|
| `MEMORY.md` | the index, with the filing rule on the first line and two empty sections |
| `history-index.md` | the empty sub-index for closed states; a template for other sub-indexes |
| `README.md` | explains the folder to anyone opening the repository; it is not a memory (Claude reads only what `MEMORY.md` indexes) |
| `.gitignore` | keeps system clutter out of Git |

The single-memory template is `memory-template.md`, beside this guide (deliberately outside
`template/`: a file that no index links would be an orphaned memory). To create the folder:

~~~bash
cp -R memory/template ~/claude-memory                              # macOS, Linux, WSL
~~~

~~~powershell
Copy-Item -Recurse memory\template $HOME\claude-memory              # Windows
~~~

## One memory: one fact per file

~~~markdown
---
name: same-name-as-the-file
description: one line saying what the memory stores and when it helps
metadata:
  type: feedback
---

The fact or rule, in one or two sentences.

**Why:** the reason, or the case that showed it.

**How to apply:** the project/client scope and decision this changes.

**Recheck:** the version, event or expiry that invalidates this fact.

Related: [[another-memory]]
~~~

- `name`: the file name without `.md`. It is also the link target.
- `metadata.type`: `user` (who you are, what you know, how you like to work), `feedback` (your
  corrections and approaches you confirmed), `project` (ongoing work, deadlines and decisions
  that code and Git do not explain) or `reference` (where to find information outside the
  project). Claude Code adds fields such as `modified` when it writes: do not add them by hand.
- `[[name]]` links point to another memory by `name`. A link without a file is an error.
- One fact per file. Two facts mean two files. Use full dates (`2026-10-28`), never "yesterday".
  Do not store what code or Git already tells you (architecture, paths, a fix already committed).
  A recurring symptom and how to clear it, or a fact that took a search across many files, is not that.
- Each memory appears on one line of exactly one index, like this:
  `- [Title](file.md) — one-line hook`. No orphans, no missing links.
- Write the hook as the situation that should make someone open the file (the symptom, the error
  text, the task), not the topic name: `— export test fails only after 23:00: fixture timezone`
  beats `— notes about exports`. The index is read to decide what to open; a topic label cannot
  answer that.

## When a memory moves up or down

- **A new memory** enters the topic sub-index, never directly into `MEMORY.md`.
- **Move up to `MEMORY.md`** only if it guides any session (who you are, what the product is,
  where the work lives), or if forgetting your rule is costly (lost data, money, repeated
  rejection) and it is not already in a rules file. One entry in, one out: a cap of ~15 entries.
- **Move down to the sub-index** when the rule moves into a project file (keep only the reason),
  or when nobody needs it without opening the topic.
- **A `feedback` memory a machine can check** (an import, a banned API, a format) belongs in a
  lint, type or test in the repo, not in memory or `AGENTS.md` prose: see `agentic-code-review`'s
  `references/encode-corrections.md`. Once the check exists, keep only the reason, or delete it.
- **Move down to `history-index.md`** when the state closes.
- **Split a sub-index in two** at ~20 entries or ~2 KB.
- **Topic subfolders** only after ~500 files, and after testing that Claude reads them: the
  documentation shows a flat folder.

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

- Secrets: passwords, keys, tokens, certificates, URLs containing credentials.
- Sensitive personal data, and other people's or your own personal data that changes no decision
  (names, addresses, identification numbers, personal email addresses). If an identifier matters,
  write a `<placeholder>`.
- What code or Git already tells you.

A private repository does not make this acceptable: Git history keeps everything forever. Before
any commit, run a secret detector (for example `gitleaks dir . --no-banner`) and search manually for
email addresses and identifiers.

## Connect the folder to a private Git repository

For the same memory on any PC:

1. Create an empty **private** repository on your chosen service.
2. Copy `template/` (above), then in the new folder: `git init -b main`, `git add MEMORY.md README.md
   history-index.md .gitignore`, `git commit -m "memory: initial folder"`, `git remote add
   origin <private-url>` and `git push -u origin main`.
3. Prefer the project's `.claude/settings.local.json` after trusting that project. Use
   `~/.claude/settings.json` (or `%USERPROFILE%\.claude\settings.json`) only for explicitly shared
   non-sensitive memory across projects:

   ~~~json
   { "autoMemoryDirectory": "~/claude-memory" }
   ~~~

   The value is an absolute path or starts with `~/`.
4. **Test before trusting it.** Open a new session, ask Claude to save a harmless fact and
   confirm that the file appeared in `~/claude-memory` and nothing reached the default folder.
   There have been public reports of Claude Code versions ignoring this setting and continuing
   to write to the old folder; if that happens, the two folders silently diverge.
5. On another PC: `git clone <private-url> ~/claude-memory` and the same setting in `settings.json`.
6. Routine: `git pull` when opening a session; when closing, `git status`, `git add <files>`,
   `git commit` and `git push`. Claude writes to the folder but does not commit. If `MEMORY.md`
   conflicts, keep both lines and move the new one to the topic sub-index.

**Notice: this shares memory across projects.** In the user's `settings.json`,
`autoMemoryDirectory` applies to every project: all read and write the same folder, `MEMORY.md`
combines them, and everything they write goes to the same repository. Do not use it this way with
projects that must not see each other (different clients, confidential work). For a single project,
put the setting in its `.claude/settings.local.json` (it applies only after trusting the folder).
A session on a PC without the setting keeps using the default folder and does not see these memories.

## Maintenance

Occasionally ask Claude to check the structure: `.md` files no index links, memories linked from
two indexes, `[[…]]` links without files, and the size of `MEMORY.md`. If `MEMORY.md` exceeds ~2 KB or ~25 lines,
some memories should move down to a sub-index.
