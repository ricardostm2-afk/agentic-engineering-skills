# Defined agents and model per task

Five Claude Code subagent definitions; use the available named type instead of `general-purpose`:

| File | Purpose | Tools | Default |
|---|---|---|---|
| `implementer.md` | a lane's code and tests with a closed brief | `Read, Edit, Write, Bash, Grep, Glob` | `sonnet`, `medium` |
| `implementer-ui.md` | an interface lane; reads only its exact design mode reference | the same | `sonnet`, `medium` |
| `retriever.md` | bounded extraction with citations, source scope and gaps; no decisions | `Read, Grep, Glob, Bash, WebFetch, WebSearch` | `haiku`, `max`, `maxTurns: 12` |
| `researcher.md` | read-only research, inventory or diagnosis | `Read, Grep, Glob, WebFetch, WebSearch, Bash` | `sonnet`, `medium` |
| `reviewer.md` | production read-only, acceptance scratch writing, fresh context | `Read, Grep, Glob, Bash, Write` | `opus`, `medium` (unless a verifier override is supplied) |

Each has a closed tool list (none launches other agents) and preloads only the skill it needs.
`claude-md-excerpt.md` is the model-per-task rule to paste into your `CLAUDE.md`; levels (short,
well-defined, complex) live in `references/task-routing.md`; model/launch policy lives in
`references/choosing-the-agent.md`.

## Install (optional)

The Claude plugin registers `retriever.md` directly as `agentic-skills:retriever`; a plugin update
makes the definition available without copying it. Confirm the available name and effective model
in the client. Do not install a duplicate plain `retriever` solely to use the plugin's copy.

Installers touch agents only with the explicit option and never overwrite an existing file:

~~~bash
./install.sh --agent claude --agents            # dry run: shows what it would do
./install.sh --apply --agent claude --agents  # copies to ~/.claude/agents
./install.sh --apply --agent claude --agents --project <repo>   # <repo>/.claude/agents
~~~

On Windows: `.\install.ps1 -Agent claude -Agents` (and `-Apply`). At the end the installer shows the
`CLAUDE.md` excerpt; paste it where you want (`~/.claude/CLAUDE.md` or the project's `CLAUDE.md`).
The installer never edits your `CLAUDE.md`. Agents are always copied, even with `--link`, because
they are yours to edit. To update an existing one, compare it manually (`diff`) with this repo's copy.
Folder-based skill installs can copy the five definitions with `--agents` as above.

## Change model and effort

Edit the agent file's `model` and `effort` lines: they are only level defaults, example model names;
the project picks its own. Names age. `model` accepts aliases `sonnet`, `opus`, `haiku`, a full
identifier or `inherit` (the session's model). `effort` ranges from `low` to `max`, and an unsupported
level falls back to the highest the model supports. Model resolution order: call parameter, agent
file, `CLAUDE_CODE_SUBAGENT_MODEL` variable, session model.

## Notes

- The main agent uses direct tools for small lookups. For bulky collection, follow
  `references/context-retrieval.md`: one helper normally, two active at most, four retrieval calls
  per change including resumes. The main agent checks decisive source ranges; no nested team.
  `maxTurns` caps one run, not the whole task or its tokens. A partial result remains partial.
- Explicit model/effort policy and host-wide forced settings may override `haiku`/max. Inspect
  actual runtime selection; do not describe a requested model as one that was observed running.
  Other hosts follow the model/effort mapping in `references/choosing-the-agent.md` with the same limits.
- `implementer-ui` has no browser tool because its name depends on your installation: add it to
  `tools` for visual proof.
- `researcher` uses Bash only for reading. `reviewer` keeps production read-only but may use
  Write/Bash for a focused acceptance test in its authorized scratch path. Scope any Bash/write
  guard accordingly; a blanket read-only guard would prevent Complete's required acceptance test.
  No default extra test-writer agent is needed.
- The `skills` field preloads skill text at agent startup, with skills already installed. If
  installed via the plugin, Claude Code shows them with the `agentic-skills:` prefix. We have not
  verified that preloading finds `agentic-implement` by its simple name: if the agent starts without
  the skill, put the prefixed name in the `skills` line.
- A zone reviewer (for example database migrations) is made by copying `reviewer.md`: change `name`
  and `description` and write that zone's requirements in the body, keeping production read-only
  and any acceptance writes limited to the authorized scratch path.
