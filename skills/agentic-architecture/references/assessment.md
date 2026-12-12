# History and coupling evidence

Read when repository-wide discovery or a frequency/co-change comparison is useful. A named module
may be assessed with its actual callers/tests/change requirement; mark omitted history measures
unmeasured. Do not widen scope merely to populate a table.

## Use one declared window

Choose `--since=<date>` and state why. Candidate discovery:

```sh
git log --since=<date> --name-only --format= -- <folders> | rg . | sort | uniq -c | sort -rn
```

Use the same window for comparisons; explain any change. Without history, use observed callers,
tests and requirements, with that limitation. Never invent change frequency.

## Measure candidates

- **Frequency:** count commits touching the candidate, not the sum of per-file counts:
  `git log --since=<date> --format=%H -- <candidate files> | wc -l`.
- **Coupling:** verify actual callers/imports, uses of internals and co-change outside the candidate:
  `git log --since=<date> --full-diff --name-only --format= -- <candidate files> | rg . | sort | uniq -c | sort -rn`.
  Search hits are candidates until checked; record totals and locations. A code graph
  (`<agentic-implement>/references/code-graph.md`) lists importers, paths and hubs fast; verify edges.
- **Deletion test:** reason where complexity would go if removed. If it vanishes, the module
  passes through; if it reappears in N callers, count/show those callers. Label this counterfactual
  reasoning, not an executed measurement.
- **Interface:** cite the inputs, ordering, errors, configuration and knowledge a caller needs.

- **Special cases:** inside the candidate, count code that exists for one situation: a branch on
  one value, a parameter one caller understands, a swallowed exception, a retry or sleep, a disabled
  test. Each is a requirement the design never accounted for. Several that share a missing concept
  are one finding: propose the change that removes them together, not a patch per case.

Report commands, checkout SHA, `file:line`, data boundaries and unmeasured values. Distinguish
observed defects, architectural hypotheses and speculative improvements. A pure function or
small file is not itself friction. Category/test reasoning: `references/deepening.md`.
