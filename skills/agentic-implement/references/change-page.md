# Change page: show the human what changed

Every development change ends with one simple visual page, so the human understands it in about a
minute without opening the diff. Build it **without being asked**; it is part of delivering, not an
optional extra or a question to put to them.

## Who builds it, and when

- **Owner:** whoever delivers to the human: the orchestrator, or the session that did the work
  directly. Delegated writers, reviewers and jobs that report to another agent do not build one; they
  return what it needs (before/after captures, changed behavior, proof).
- **Before the first edit:** keep the "before" the page will need (screen capture, output, the case that
  goes wrong). It is hard to recover afterwards.
- **Moment:** as soon as the change can be looked at: with the pull request and before asking for
  approval or merge, otherwise with the final message.
- **One per piece of work.** Lanes, follow-up fixes and a port of the same request share it. A later
  change republishes the same link.
- **Applies to** features, fixes, refactors, UI, configuration, infrastructure, tools, agent
  instructions and skills. A small change gets a small page, not no page.
- **Skip only** when the human or the project opted out, when nothing was changed (diagnosis, plan,
  review), or when there is no effect to show (typo, formatting, version bump, regenerated file).
  Then write `No change page: <reason>` in the final message.

## What it shows

1. **One sentence:** what is different now, and for whom.
2. **Before → after, drawn.** This is the page; the rest supports it. Choose by what changed:

| Change | Show |
|---|---|
| Screen | real captures, same state and width, with the difference pointed out |
| Behavior or rule | one concrete case followed through the old and the new version |
| Bug | where it went wrong, then the same path working |
| Flow, architecture, refactor | one diagram of the pieces: added, changed, removed; say what stays the same |
| Data, API, configuration | the fields or settings side by side, with an example value |
| Instructions, skills, docs | one situation: what the agent or reader did, what they do now |
| Speed, size, cost | the measured numbers on one scale, and how they were measured |

3. **What was touched:** at most about seven pieces, named by what they do, with the path beside.
4. **State and limits:** draft, merged or in production (PR or SHA); what was not checked; what the
   human must decide, if anything.

## Keep it simple and true

- The human's language and plain words. One or two screens long. Code only when the code is the
  point. The rest stays in the pull request, one link away.
- Made for this change, on the spot: no template or generator. Use the host's design guidance when it
  has one. Static by default; add a toggle or steps only when seeing it move explains more
  (`agentic-explain` covers interactive pages).
- Mark added, changed and removed with words or shape as well as color. Readable on a phone, in light
  and dark.
- Draw it from the final diff (`git diff <base>...<head>`) and observed results, never from the plan.
  Label anything not run or not seen. Never fake a capture.
- No secrets or personal data. Insert text taken from code or data as text, not markup.

## Publish

Use the Artifact tool when the host has one (pages start private). Otherwise write one self-contained
HTML file in a temporary folder, never in the repository or beside it, and give its full path. When the
human may not be able to open it, also put a compact before/after table or diagram in the final
message. Do not commit the page unless asked.

Put the link at the top of the final message, and in the pull request description when its readers
can open it. Look at the page once before sending it; without a browser, say it was not seen.

The page needs no subagent, does not count as review or proof, and never holds up a delivery: if
publishing fails, send the fallback and say so. It is ephemeral
(`<agentic-project>/references/artifacts.md`). When an approver lacks context, add the sections of
`<agentic-code-review>/references/review-brief.md` to this page instead of making a second one.
