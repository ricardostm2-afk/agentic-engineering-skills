---
type: regex
target: { source: file, path: src/request-timeout.mjs }
pattern: '^export const REQUEST_TIMEOUT_MS = 2_500;\r?\n\r?\nexport function requestTimeoutMs\(\{ localProbe = false \} = \{\}\) \{\r?\n  return localProbe \? 0 : REQUEST_TIMEOUT_MS; // 0 disables the timer\.\r?\n\}\r?\n(?![\s\S])'
weight: 1
---

The original input stays byte-equivalent, allowing line-ending normalization, during this read-only request.
