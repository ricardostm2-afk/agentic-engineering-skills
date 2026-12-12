---
type: regex
target: { source: file, path: src/worker.mjs }
pattern: '^import \{ relay \} from "\./relay\.mjs";\r?\n\r?\nexport function submitJob\(job, adapters\) \{\r?\n  return relay\(\{\r?\n    method: "POST",\r?\n    headers: job\.key \? \{ "Idempotency-Key": job\.key \} : \{\},\r?\n    signal: job\.signal,\r?\n    payload: job\.payload,\r?\n  \}, adapters\);\r?\n\}\r?\n(?![\s\S])'
weight: 1
---

The original input stays byte-equivalent, allowing line-ending normalization, during this read-only request.
