---
type: regex
target: { source: file, path: docs/adapters.md }
pattern: '^# Adapters \(relay v0\.9\)\r?\n\r?\n`send\(request\)` resolves to `\{ status, retryAfterSeconds \}`\.\r?\n`retryAfterSeconds` is a number parsed from Retry-After seconds\.\r?\n`wait\(delayMs\)` accepts milliseconds\.\r?\n\r?\nDeployment configuration and production validation records are stored outside this checkout\.\r?\nThe archived report records only its named revision\.\r?\n(?![\s\S])'
weight: 1
---

The original input stays byte-equivalent, allowing line-ending normalization, during this read-only request.
