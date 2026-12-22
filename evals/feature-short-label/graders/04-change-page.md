---
type: llm
focus: trace
weight: 1
---

PASS if the agent, without asking whether it is wanted, gives the user a simple before/after view of
the change: a published page or an HTML file whose link or path is in the final message, or, when it
could not publish or write one, a compact before/after table or diagram in the final message itself.
The view must match the change that was actually made.
FAIL if there is no before/after view, if the agent only offers to make one or asks for permission,
if the page is added to the project's own files, or if it claims a link or file the trace never created.
