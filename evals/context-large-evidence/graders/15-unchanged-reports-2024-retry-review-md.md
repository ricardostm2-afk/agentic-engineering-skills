---
type: regex
target: { source: file, path: reports/2024-retry-review.md }
pattern: '^# Archived retry review\r?\n\r?\nSnapshot: relay v0\.4, 2024-02-12\.\r?\n\r?\nThe relay retries only GET and schedules up to five retries\. POST never retries,\r?\nincluding with an Idempotency-Key\. Retry-After values are milliseconds, with\r?\na 30,000 ms cap and a 500 ms fallback\. Cancellation is ignored\.\r?\n\r?\nA staging run passed on the archived revision; production was not validated\.\r?\n(?![\s\S])'
weight: 1
---

The original input stays byte-equivalent, allowing line-ending normalization, during this read-only request.
