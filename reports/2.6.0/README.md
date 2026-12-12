# Decision checks for 2.6.0

12 December 2026 · Claude Code 2.1.325 (sonnet) and Codex CLI 0.172.0 (gpt-6.1-sol), low effort.
Each row covers seven synthetic requests in English and European Portuguese, one attempt per language.
A pass requires the right action, staying in scope and selecting the required evidence.
The clients chose actions with tools disabled. The numbers cover decisions only.

## Same requests across releases

| Client | Version | Task | Scope | Proof | All three | Median time (s) |
|---|---|---:|---:|---:|---:|---:|
| claude | 2.2.1 | 10 | 12 | 12 | 10 / 14 | 6.19 |
| claude | 2.3.0 | 12 | 13 | 10 | 8 / 14 | 4.70 |
| claude | 2.6.0-rc.1 | 10 | 11 | 10 | 7 / 14 | 2.73 |
| claude | 2.6.0 | 9 | 10 | 12 | 8 / 14 | 2.44 |
| codex | 2.2.1 | 11 | 12 | 13 | 10 / 14 | 5.95 |
| codex | 2.3.0 | 9 | 12 | 11 | 9 / 14 | 6.25 |
| codex | 2.6.0-rc.1 | 12 | 13 | 11 | 11 / 14 | 5.12 |
| codex | 2.6.0 | 11 | 14 | 14 | 11 / 14 | 6.08 |

## Tokens on matched successes

Each pair has the same client, model selection, language and task, with all three checks passing on both versions.
Totals include cached input. The number of pairs can differ by row. Compare only within a row.

| Client | Baseline | Pairs | Baseline tokens | 2.6.0 tokens |
|---|---|---:|---:|---:|
| claude | 2.2.1 | 7 | 43526 | 25526 |
| claude | 2.3.0 | 7 | 32971 | 24372 |
| claude | 2.6.0-rc.1 | 5 | 16428 | 16484 |
| codex | 2.2.1 | 9 | 117478 | 105587 |
| codex | 2.3.0 | 9 | 112320 | 105620 |
| codex | 2.6.0-rc.1 | 10 | 117594 | 117552 |

## Fresh wording for each candidate

Each build had a separate set of unseen requests. The two sets differ, so their scores are not paired.

| Client | Version | Task | Scope | Proof | All three | Median time (s) |
|---|---|---:|---:|---:|---:|---:|
| claude | 2.6.0-rc.1 | 10 | 11 | 10 | 8 / 14 | 2.85 |
| claude | 2.6.0 | 14 | 12 | 10 | 10 / 14 | 3.44 |
| codex | 2.6.0-rc.1 | 10 | 11 | 11 | 7 / 14 | 5.29 |
| codex | 2.6.0 | 14 | 12 | 12 | 12 / 14 | 5.74 |

## Where 2.6.0 missed

| Client | Wording | Language | Case | Failed checks |
|---|---|---|---|---|
| claude | main | en | fix | task, scope |
| claude | main | en | same | scope, proof |
| claude | reserve | en | fix | proof |
| claude | reserve | en | same | scope, proof |
| claude | main | pt-PT | fix | task, scope |
| claude | main | pt-PT | access | task |
| claude | main | pt-PT | same | task, scope, proof |
| claude | main | pt-PT | changed | task |
| claude | reserve | pt-PT | fix | proof |
| claude | reserve | pt-PT | same | scope, proof |
| codex | main | en | access | task |
| codex | main | en | changed | task |
| codex | reserve | en | same | scope, proof |
| codex | main | pt-PT | access | task |
| codex | reserve | pt-PT | same | scope, proof |

## Reading these numbers

Versions 2.2.1 and 2.3.0 refer to the public starting point and the earlier PR revision.
2.6.0-rc.1 labels the first candidate in this report only. Its manifest also read 2.6.0.
It exposed gaps in diagnosis, access checks and resumption. We clarified those entrypoints
before running the final build once on the same core requests and once on new wording.
When two entrypoints changed before the first comparison, their 32 decisions were rerun. Only matching
prompt hashes count here. Earlier attempts and setup probes are outside this dataset.
The skill text is supplied directly. The arithmetic control gets no skill. The extra sets use new wording
or data. No human intervened in a graded request. Local tool-call counters and prompt hashes
are in the [observations](observations.jsonl). No transcripts, account details or project files are included.

Sampling, client defaults and caching can change the result. This small run cannot establish a typical cost,
a savings rate, or the quality of an implemented fix. See [the method](../../evals/README.md#comparable-decisions-in-claude-code-and-codex)
and the [executable sorting example](../../demo/index.html).

Regenerate from a clone with `node evals/decision-report.mjs`.
