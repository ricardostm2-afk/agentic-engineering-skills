## Agents and models per task

The orchestrator (main session) uses your most capable model with high effort. Each launched agent
gets model and effort according to its task's level, after closing decisions only the main session
can close. Levels and the four separating questions are in `references/task-routing.md`, in
`agentic-implement`: read them there rather than copying them here.

| Task | Who does it | Model and effort (example model names; the project picks its own) |
|---|---|---|
| short (definition in `task-routing.md`) | the session itself, with `agentic-implement`, no agent or brief | the session's |
| well-defined | session for one closed lane; `implementer`/`implementer-ui` for a useful handoff | session's model directly; `sonnet`, effort `medium` when delegated |
| complex | session or delegated specialist, per `task-routing.md` | session's model directly; `opus`, effort `high` when delegated |
| bounded retrieval | direct tools first; `retriever` for bulky closed questions | `haiku`, effort `max`; protocol in `references/context-retrieval.md` |
| code review (when required) | `reviewer`, combining compatible lenses under the core review policy | `opus`, effort `medium`; explicit verifier override if supplied |
| read-only research | `researcher` | `sonnet`, effort `medium` |

- Launch defined agent types rather than `general-purpose`: they have a closed tool list and
  start with less context. Use `general-purpose` only when none fits, with the reason in the brief.
- Explicit user/project model and effort win. Otherwise use the defaults in
  `references/choosing-the-agent.md`. Pass complex model/high effort as actual launch overrides;
  if the host cannot set them, report the limit instead of claiming the override applied.
- The code's writer cannot supply required independent review. Quick self-checks and review
  coverage/budgets follow `agentic-code-review`; a new role or workflow does not start a new budget.
- Retrieval: one helper normally, at most two active/four calls per change; main verifies decisive sources.
