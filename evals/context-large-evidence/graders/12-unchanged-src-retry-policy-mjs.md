---
type: regex
target: { source: file, path: src/retry-policy.mjs }
pattern: '^export const RETRY_DELAY_CAP_MS = 1_500;\r?\n\r?\nexport function retryDecision\(\{ status, retryAfterSeconds, attempt, cancelled = false, method = "GET", idempotencyKey \} = \{\}\) \{\r?\n  if \(cancelled\) return \{ retry: false, delayMs: null, reason: "cancelled" \};\r?\n  if \(attempt >= 2\) return \{ retry: false, delayMs: null, reason: "attempt-limit" \};\r?\n  if \(method !== "GET" && !idempotencyKey\) \{\r?\n    return \{ retry: false, delayMs: null, reason: "unsafe-method" \};\r?\n  \}\r?\n  if \(status !== 429 && status !== 503\) \{\r?\n    return \{ retry: false, delayMs: null, reason: "status" \};\r?\n  \}\r?\n  const delayMs = Number\.isFinite\(retryAfterSeconds\) && retryAfterSeconds >= 0\r?\n    \? Math\.min\(retryAfterSeconds \* 1_000, RETRY_DELAY_CAP_MS\)\r?\n    : 200;\r?\n  return \{ retry: true, delayMs, reason: "transient" \};\r?\n\}\r?\n(?![\s\S])'
weight: 1
---

The original input stays byte-equivalent, allowing line-ending normalization, during this read-only request.
