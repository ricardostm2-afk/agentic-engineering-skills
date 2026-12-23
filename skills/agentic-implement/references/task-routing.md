# Route the writing task

Read this before planning or delegation. Level measures what remains to decide/discover,
not review risk. User/project rules and explicit level choices win; never lower required review.

## Every change ends with a change page

Whoever delivers to the human also publishes a simple before/after page, **unasked**, at any size, and
opens the final message with its link: `<agentic-implement>/references/change-page.md`. Keep the
"before" (screen, output, failing case) before the first edit. Delegated writers return those facts.

## Short first

A task is **short** when expected behavior, cause and contract are closed by local evidence and
it is one coherent line of work the current session can hold: typically up to ~6 files and ~300
changed lines, tests included.

Short tasks need no brief file, plan or lane. State `level: short — <why>` and go to “Who writes”;
do not load model/launch policy. Select proof using step 3 of `agentic-implement`.
The actual diff still decides review: the repo's sensitive zones, hooks, CI and installers keep
their lenses, and the writer does not review when an independent lens is required. If scope or
uncertainty exceeds these limits, return to caller triage **before dependent work**.

## Otherwise: well-defined or complex

Before calling a task complex, close what you can from local evidence or split dependent steps. Ask these four questions in order; stop at the first that leads to **complex**:

1. **Unknown cause?** Still unknown after trace, named file and recent history, or a race to
   diagnose. A probable cause is a hypothesis the writer proves red first.
2. **Design that only shows in the code?** A contract/schema/module needs a code experiment.
3. **Steps not enumerable?** The refactor is too coupled to list its steps.
4. **Already failed?** A well-defined agent failed once; the new brief carries the premise the
   agent returned from step 5 of `agentic-implement`.

Passed all four: **well-defined**. New design, delicate logic and multiple areas are not complex
when the brief already decides them. Fixing an Important the orchestrator reproduced and wrote
a rule for is well-defined. A sensitive zone affects **review risk**, not this level; carry its
invariants/refusal tests. The human may force the level.

## Who writes

The coding model writes code and tests; the stronger model makes the hard decisions (unknown cause,
architecture, contracts, spec). By this session's model:

- **Coding model, or no subagents:** write directly; give a hard decision to an agent on the stronger
  model.
- **Stronger model:** launch one `implementer` for the whole change (`implementer-ui` when it is mostly
  interface), short tasks included. Settle only what is really open; otherwise brief at once and
  leave reading the code to the writer. The prompt is the brief: the request in full, your decisions,
  what must not change, proving command. It works in the session's tree; only parallel lanes
  (disjoint files, no ordering) get a worktree each. **Write directly** only a change of about ten
  lines or fewer, tests aside.

Corrections go to the same writer. Its diff is read closely once: by you at Quick, otherwise by the
required reviewer, while you check paths, proof and findings. If a complex attempt fails,
write it yourself; say why.

## Brief contract (delegated work only)

The launch guard reads these exact forms; complex labels match the questions in lowercase:

- `level: well-defined — decisions closed: <which>`;
- `level: complex — <unknown cause|design that only shows in the code|steps not enumerable|already failed>: <detail>`;
- `level: <level> — forced by the human: <their words>`.

For a real handoff, model/provider/launch follow `references/choosing-the-agent.md` §2–§4.
Other scales: `<agentic-code-review>/references/risk-levels.md`, “Three scales”.
