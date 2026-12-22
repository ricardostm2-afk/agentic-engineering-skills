# Published pages: lifetime and upkeep

Read before publishing a page (Artifact or a local HTML deliverable) that a skill produces: an
explanation, a report, a change page, a review brief, a decision page, variants or a board. Capability names
follow `host-compatibility.md`.

## Decide the lifetime first

Ask how long the page stays relevant, and say the answer in the delivery line.

| | Ephemeral | Living |
|---|---|---|
| Serves | one moment: a review, a decision, a meeting, a hypothesis | ongoing work: a project, a launch, a queue |
| Data | snapshot at a stated SHA, date or query | live on each open, or refreshed on a cadence |
| Upkeep | none | a named owner (a person, or an agent run they approved) |
| Shows | what it is a snapshot of | when it was last refreshed |
| Ends | once someone acted on it (merged, decided, met) | when the initiative ends |

Default to **ephemeral**. Most skill output is: an explanation, an architecture report, a change page
(`<agentic-implement>/references/change-page.md`, one per delivered change), a review brief, a
decision page, variants. Make a page living only when the human asks for something they
or their team will open repeatedly, and name its owner and refresh path before building it.

## Ephemeral pages

- Pin what the snapshot is of (base and reviewed SHA, date, data range) at the top.
- Revisions in the same task republish **the same artifact** (a new version at the same link),
  never a second page with a near-identical title.
- Do not keep it current after it served its moment. A stale snapshot is fine; a snapshot that
  pretends to be current is not.
- Before letting it go, check whether its **format** earned reuse: when the human asks for the
  same kind of page a second time, offer to capture its structure as guidance in the relevant
  skill or project reference (what to include and why), not as a fixed generator.

## Living pages

- Refresh path, one of: live data through the viewer's own connectors on each open; stored data
  the page keeps between visits; or a scheduled task that republishes it, run in the cloud so it
  does not depend on a laptop being awake. Creating a schedule needs the human's authorization.
- Always show the last-refresh time and its source on the page.
- One link for its whole life: updates are new versions of the same artifact.
- The board (`board.md`) is a living page with its own rule: only the orchestrator syncs it, and
  never from a scheduled task. That rule wins over this section.
- When the initiative ends, say so on the page or offer to retire it; do not leave it looking live.

## Drift

A page can change kind. An ephemeral page reopened and refreshed week after week has become living:
give it an owner and a refresh path, or tell the human it is a stale snapshot. A living page nobody
opens any more is a candidate to retire.

Source: "How the Claude Code team uses Artifacts" (claude.com, 2026-12-16): the ephemeral/living
split, review briefs, decision pages ("midputs") and saving a format before discarding a page.
