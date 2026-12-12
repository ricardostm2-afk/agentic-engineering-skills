---
type: regex
target: { source: file, path: src/relay.mjs }
pattern: '^import \{ retryDecision \} from "\./retry-policy\.mjs";\r?\n\r?\nexport async function relay\(request, \{ send, wait \}\) \{\r?\n  for \(let attempt = 0; ; attempt \+= 1\) \{\r?\n    const response = await send\(request\);\r?\n    const decision = retryDecision\(\{\r?\n      status: response\.status,\r?\n      retryAfterSeconds: response\.retryAfterSeconds,\r?\n      attempt,\r?\n      cancelled: request\.signal\?\.aborted === true,\r?\n      method: request\.method,\r?\n      idempotencyKey: request\.headers\?\.\["Idempotency-Key"\],\r?\n    \}\);\r?\n    if \(!decision\.retry\) return response;\r?\n    await wait\(decision\.delayMs\);\r?\n  \}\r?\n\}\r?\n(?![\s\S])'
weight: 1
---

The original input stays byte-equivalent, allowing line-ending normalization, during this read-only request.
