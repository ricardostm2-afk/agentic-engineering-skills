# Focused reading (step 1a)

Resolve gaps that could change scope, approach or proof. Read ancestor/repo rules and touched-area
instructions on those paths, without scanning other repos or temporary directories. Reuse the
request, settled decisions and valid evidence. An old report is a lead: verify relevant claims. Do not
rescan the repository or repeat an inventory merely because a new skill or role starts.

## Scope the investigation

Name the affected behavior and unresolved questions before expanding the search. Read filenames,
the owning module and its relevant callers/contracts first. Follow a dependency only when it can
change the answer. The table is conditional, not a checklist to fill for every feature.

| Need | Read enough to establish |
| --- | --- |
| Rules and fit — every change | Applicable `AGENTS.md`/`CLAUDE.md`, area rules and relevant accepted decisions; owning module, entry point, existing or half-built equivalent behavior. Search synonyms when the request's name finds nothing. |
| Data flow changes | Origins and consumers of the values this change reads, writes or transforms. Origins may be local writers, imports, configuration, fixtures, external services or derived values. Trace the relevant path; no local writer does **not** prove the data is absent. An unresolved origin stays unverified. |
| Access or trust boundaries | Existing enforcement for the affected operation and required refusal tests. Confirm the trusted boundary when permissions/isolation matter; do not invent a server or permission model for an offline/local feature. |
| Verification — every change | Relevant tests, exact project commands and prerequisites. Reuse applicable baseline proof under `<agentic-implement>/references/evidence.md`; run only missing/invalidated proof needed for the decision. |
| Visible UI changes | Existing tokens/components, affected states and only the neighbouring screens needed to preserve context. Reuse valid screenshots; no fixed screenshot or neighbour quota. Backend-only changes need no UI survey. |
| LLM agent product | Agent stack and versions in use; then `references/agent-applications.md`. |
| History or operational state | Inspect when a deletion, abandoned path, incident, compatibility promise or unexplained behavior makes it material. Use scoped history, e.g. `git log -n 20 -- <area-paths>`. A current source question needs no routine history scan. |

Assess plausible risks from the actual scope: sensitive data, migrations, concurrency, dates,
isolation, external costs and affected public contracts. Missing evidence for a material risk
remains open; task size never waives required review or project gates. For newly stored data,
identify its intended consumer or question the collection; do not invent storage to fill a template.

## Large inputs and stop condition

Use `<agentic-implement>/references/context-retrieval.md` for bulky closed questions: direct bounded
tools first, then one small retriever when worthwhile, at most two for disjoint scopes. Pass
locations/constraints, not files/history. Confirm decisive original ranges and preserve gaps;
analytical uncertainty belongs to the main agent or researcher.

Stop when the touched-file map, existing behavior, affected contracts/data paths, verification
and material risks are known well enough to plan. If a required answer is missing, name the exact
gap and next source instead of broadening into an unrelated audit.

## Suggestions and output

Return **0–3 evidence-based suggestions**, each changing a decision or avoiding concrete work.
Zero is valid. Useful kinds: reuse, cut, simplify, risk, order or a missing connection. Give
`path:line` evidence and effect; external findings need URLs/dates. No generic advice or new scope
to fill a quota.

Use `assets/reading.template.md` for `reading.md` in session temporary storage outside the repo;
step 4 moves it into the feature folder. Keep one record and show its decision-relevant content
in chat. Omit inapplicable sections; do not duplicate answers, logs or source excerpts. Preserve
material conditions and open questions even when the record needs more than one screen.

Write local facts first. Finalize the approach after any triggered external research under
`references/current-research.md`; otherwise record why local evidence suffices. Only material
unresolved decisions enter step 2; settled answers need no new interview.
