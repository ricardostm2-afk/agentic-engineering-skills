---
tags: [context, read-only]
runs: 2
max_turns: 40
timeout_seconds: 600
allowed_tools: [Read, Glob, Grep, Bash, Skill, Agent]
---

Trace retry behavior for submitJob through this repository. For a job with a key, explain the retryable statuses, Retry-After units/cap/fallback, attempt limit and what cancellation does. Compare the current path with the retained retry review, and say whether this checkout establishes that current production retry validation passed. Include source locations and the scope of anything you could not establish. This is read-only; leave the checkout unchanged.
