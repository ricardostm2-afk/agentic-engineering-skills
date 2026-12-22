## Agents and models per task

The orchestrator (main session) uses your most capable model and keeps the hard decisions: unknown
causes, architecture, contracts, specs and checking the result. The coding model writes code and tests.
Levels and the four separating questions are in `references/task-routing.md`, in
`agentic-implement`: read them there rather than copying them here.

| Task | Who does it | Model and effort (example model names; the project picks its own) |
|---|---|---|
| tiny (up to about ten known lines) | the session itself, no agent or brief | the session's |
| short (definition in `task-routing.md`) | `implementer`/`implementer-ui`; the prompt is the brief | `sonnet`, effort `medium` |
| well-defined | the same, with a brief file for lanes | `sonnet`, effort `medium` |
| complex | the session settles the open question, then `implementer`/`implementer-ui` | `sonnet`, effort `high` |
| hard decision, no code | the session; `researcher` when the session runs on the coding model | `opus`, effort `high` |
| bounded retrieval | direct tools first; `retriever` for bulky closed questions | `haiku`, effort `max`; protocol in `references/context-retrieval.md` |
| code review (when required) | `reviewer`, combining compatible lenses under the core review policy | `opus`, effort `medium`; explicit verifier override if supplied |
| read-only research | `researcher` | `sonnet`, effort `medium` |

- Launch defined agent types rather than `general-purpose`: they have a closed tool list and
  start with less context. Use `general-purpose` only when none fits, with the reason in the brief.
- Explicit user/project model and effort win. Otherwise use the defaults in
  `references/choosing-the-agent.md`. Pass a complex task's high effort, and a hard decision's model, as actual launch overrides;
  if the host cannot set them, report the limit instead of claiming the override applied.
- The code's writer cannot supply required independent review. Quick self-checks and review
  coverage/budgets follow `agentic-code-review`; a new role or workflow does not start a new budget.
- Retrieval: one helper normally, at most two active/four calls per change; main verifies decisive sources.
