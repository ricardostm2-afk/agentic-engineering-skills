# Choosing the agent and effort

For actual delegation in step 2 of `agentic-fix` or step 5 of `agentic-feature`, choose here, in
order, the **level**, **model and effort**, and **agent** (Claude or Codex). Who writes, and when the
session edits directly, is in `references/task-routing.md`. Required independent review uses the panel's
policy (`<agentic-code-review>/references/panel-and-rounds.md` §3).

This page's level is the agent's, from the brief's `level:` line. It is neither the review level
nor the feature track: the three scales and their mappings are in
`<agentic-code-review>/references/risk-levels.md`, “Three scales”.
Bounded retrieval uses its own closed-question protocol, not a writing-task classification.

The user's model rules (global or repo `CLAUDE.md` or `AGENTS.md`) override this page.

## Resume invariants

<!-- card:execution -->
Keep settled scope/authorization. Provider changes need an explicit order; user model/effort wins.
The session decides; the coding model writes, except tiny edits (`task-routing.md`, “Who writes”).
<!-- /card:execution -->

## 1. The level

Reuse the level already selected with `references/task-routing.md`; read that short capsule only
if classification is missing or scope changed. It owns short criteria, the four questions and
launch-guard `level:` forms. Short execution does not load the rest of this file.

## 2. Model and effort

The project chooses its models and efforts, and the user's rule always wins. Without one, for example:

| Level | Claude | Codex |
|---|---|---|
| bounded retrieval | haiku, effort max | gpt-6-luna, effort max |
| well-defined | Sonnet 5.6, effort medium | gpt-6.1-sol, effort medium |
| complex | Sonnet 5.6, effort high | gpt-6.1-sol, effort high |
| hard decision, no code | Opus 5.6, effort high | gpt-6.1-sol, effort high |

Hard decisions are an unknown cause, architecture, contracts, specs and material trade-offs. A session
on that model keeps them; one on the coding model launches `researcher` with that model and effort.

These are fallback examples, never an override of an explicit model/effort or project mandate.
Use medium for bounded work and high for complex work. Use max
only for a demonstrated persistent problem or explicit user/project instruction; record why.
Cheap retrieval is separate: Haiku and gpt-6-luna use max; other very cheap models use high when supported.
If unavailable, use the highest supported effort and report it; keep the retrieval limits.
Names age: use the active provider's available model, without changing provider automatically.

Retrieval is extraction, not a cheaper classification for diagnosis/design/review. Follow
`references/context-retrieval.md` for routing, packet/source checks, call limits and fallback.
Do not assume Explore/general-purpose is cheap: select the supported profile/model explicitly.

Done when the agent launch names model and effort.

## 3. Claude or Codex

Use the orchestrator's agent. The other is involved only on an explicit human request for that work
(a lane, fix, review or verifier), valid only for that work.

- Low headroom at the orchestrator's provider (less than 20% in the week or 5 h window) does not
  change the agent: tell the human the remaining headroom and ask whether they want the other for this work.
- Work only the other can do (because of tool, access or environment) also requires asking the
  human before launching it.

Tell the human in one line: `agent: <Claude|Codex> — <why>`.

Done when the human has the `agent:` line; the other agent is named only on their request.

## 4. Launch

If `AGENTS.md` or `CLAUDE.md` names a launch script, every lane and job goes through it. Before
launching, the script measures the machine and checks owners, scope, guards on shared meeting files
and a closed brief. Concurrency comes from that measurement, not a fixed number.

For Claude subagents, launch the definitions in `assets/agents/` rather than `general-purpose`:
they have a closed tool list and start with less context. The plugin registers them as
`agentic-skills:<name>`. To adapt them to project rules, or without the plugin, install them in the
agents folder (`install.sh --agents`, or copy files without overwriting existing ones):

- `assets/agents/implementer.md`: a lane's code and tests.
- `assets/agents/implementer-ui.md`: a UI lane; preloads only `agentic-implement`, and reads the
  exact design build/targeted reference, rules and proof passed in its brief.
- `assets/agents/retriever.md`: bounded evidence extraction on a small model; no skill preload,
  nested delegation or decisions. Direct tools handle a tiny lookup without launching it.
- `assets/agents/researcher.md`: research by axis, inventory or read-only diagnosis;
  receives question, limits and return format from the calling skill.
- `assets/agents/reviewer.md`: fresh-context review; production stays read-only, with scoped scratch
  writing for its independent acceptance test. The brief comes from `agentic-code-review`.

The project chooses model and effort; for implementation follow §2.
`assets/agents/claude-md-excerpt.md` is the model-per-task rule to paste into `CLAUDE.md`, and
`assets/agents/README.md` explains changing each agent's model and effort. Check installed skill
names: preloading includes only `SKILL.md`, not references. Without a script:

- **Claude**: subagent with section 2's model and effort, in the session's tree, or in its lane's
  worktree when lanes run in parallel.
- **Codex**: use the job launcher named by the project's `AGENTS.md` or `CLAUDE.md`, with a model
  and effort it accepts; without a launcher,
  `codex exec -m <model> -c model_reasoning_effort="<effort>" -C <worktree> - < <brief>`. The job
  uses observed Git/worktree capabilities and existing authorization under
  `<agentic-project>/references/host-compatibility.md`. Use an allowed same-provider sequential
  route when it preserves scope; if a necessary action remains blocked, report the exact operation
  and error. A different provider requires an explicit decision. Never switch to Claude
  automatically; record the decision on the `agent:` line.

**Job without subagents** (launcher disables Codex multiagents, or the agent lacks that tool): the
brief says to load `agentic-implement` and only exact writer references from another skill
(`<agentic-fix>/references/writer-steps.md`, the vocabulary of `agentic-architecture`); never run an orchestrator skill in full
(`agentic-feature`, the `agentic-code-review` panel). Lanes, panels and verifiers require subagents
the job does not have, and the plan is already decided in the brief. A review assigned to a job
follows “In other agents” in `<agentic-code-review>/SKILL.md`.

Done when the chosen agent has started with brief, model and effort.
