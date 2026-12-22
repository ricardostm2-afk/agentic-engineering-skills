# Review brief page (optional)

Sections that introduce a change to the human who will approve or merge it. Every change already gets
a change page (`<agentic-implement>/references/change-page.md`). Extend **that same page** with the
sections below when the human asks for a brief, or when a Standard or Complete change goes to a human
reviewer who lacks its context (a batch of PRs, a delegated feature, a port). Otherwise the change page
is enough. The brief never replaces the validated report: it is built from it.

## Content

Explain from first principles, for a reader with little context:

1. **Pinned state:** base, reviewed SHA, level and reason, date. Nothing on the page is newer.
2. **Intent:** what the change is for, in the human's words or the spec's.
3. **Before and after:** the behaviour, flow or structure, drawn when a diagram is clearer
   than prose (inline SVG). For UI, the before/after captures from the design proof.
4. **What changed, by area:** each with `file:line` links, and what it could break
   (`blast-radius.md` when computed).
5. **Findings and responses:** each Important with its response and proof; Nits as one list.
6. **Not covered:** unread scope, unrun checks, missing independence.
7. **Decision asked:** what the human must decide (merge, choose, answer) and the recommendation.

No secrets, tokens or personal data from the repository or logs; insert text taken from code or
data as text, not markup.

## Lifetime

Ephemeral (`<agentic-project>/references/artifacts.md`). A new review round republishes the same
page with the new SHA. The page ends at merge or close; do not keep it current afterwards.

A standing queue of changes awaiting the human's review is a **living** page with its own owner
and refresh path; build it only when the human asks for one.
