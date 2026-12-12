# Claude Code memories

Claude Code's auto-memory folder, versioned with Git for use on any PC. This `README.md` is not
a memory: Claude reads only what `MEMORY.md` indexes. The full guide is in `memory/GUIDE.md` in
the agentic-skills repository.

## Structure

- `MEMORY.md`: short index, target ~2 KB/~25 lines, loaded each session (host limit: 200 lines or 25 KB).
- `index-<topic>.md`: one sub-index per topic, read only when the task touches that area. Up to ~20 entries/~2 KB.
- Every other `.md`: one fact per file, with `name`, `description` and `metadata.type`
  (`user`, `feedback`, `project` or `reference`), and `[[name]]` links to related memories.
- Flat folder: subfolders only after ~500 files and after testing that Claude reads them.

## Maintenance rules

1. A new memory enters the topic sub-index, never directly into `MEMORY.md`.
2. Move up to `MEMORY.md` only what guides any session, or a rule that is costly to forget. One in,
   one out, with at most ~15 entries.
3. Move down to the sub-index when the rule moves into a project file (keep only the reason);
   move down to `history-index.md` when the state closes.
4. Each memory appears on exactly one index line. No orphans, no missing links.
5. Save a fact when it repeats, not on first sight; a working fact moves up after three sessions
   (`**Seen:**` dates). Contradicted by actual output: fix or delete it now, never keep both.
6. Write each index hook as the symptom or situation that should open the file, not the topic
   name. Never prune by age or keep only "the latest N"; retire on contradiction or disuse.
7. At the end of a task, ask once what the next session would have to rediscover; most times the
   answer is nothing.

Memory does not override current rules, grant authorization or change provider/model policy.
Recheck facts when scope, version or expiry changes. Do not preload unrelated topics/history.

## What never goes in

Secrets (passwords, keys, tokens), sensitive personal data and personal data. An identifier that
changes no decision becomes a `<placeholder>`. Before every commit: a secret detector
(`gitleaks dir . --no-banner`) and a search for email addresses.

## Use on another PC

~~~bash
git clone <private-url> ~/claude-memory
~~~

Prefer that project's `.claude/settings.local.json`: `"autoMemoryDirectory": "~/claude-memory"`.
Using `~/.claude/settings.json` shares it across every project; do this only when explicitly
intended, never across confidential clients. `git pull` when opening a session; when closing,
`git status`, `git add <files>`, `git commit` and `git push`.
