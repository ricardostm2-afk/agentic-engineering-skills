# Read-only diagnosis

Use this route when the request asks for diagnosis without a fix, or when a fix must stop because
proof, access or authorization is missing. It is a valid stopping point, not permission to guess.

## Contract

Keep the reported scope. Reproduce the symptom with the smallest available command, or report the
exact prerequisite that prevents a red loop. Read existing logs, history and working twins; do not
edit source, tests, fixtures, configuration or lockfiles. Do not add temporary logs or probes to the
repository. If instrumentation is necessary, ask for a captured artifact or use an external,
authorized probe; otherwise stop with `missingProof`.

Return a data-only report with `status: diagnosis-only`, relative `scope`, `symptom`, `expected`,
`observed`, `diagnosisStatus` (`confirmed` or `unconfirmed`), `rootCause`, `proof` (`command` and
`red`/`blocked` result), `nextStep`, `changedFiles: []`, `instrumentation: none`,
`effectAuthorization: not-requested`, and a `missingProof` array. An unconfirmed cause or blocked
proof must name what remains unknown. Do not report a fix, green result or safety claim.

Validate the packet with `scripts/diagnosis-only.mjs` when a machine-readable handoff is useful:
`validateDiagnosisReport(report)` is pure and never reads the repository or environment.

## Check the workspace

From the repository root, set FIX_SKILL to the installed agentic-fix folder. Capture a digest
before investigating. Run only known read-only checks, using a disposable copy if a command
could write cache files, update dependencies or call another service.

~~~sh
before="$(node "$FIX_SKILL/scripts/workspace-proof.mjs")" || exit 2
# Perform the read-only investigation here.
node "$FIX_SKILL/scripts/workspace-proof.mjs" "$before"
~~~

The helper checks the Git branch, index, tracked files and non-ignored untracked files, including
pre-existing edits. It reads workspace files locally and prints only a digest or a verdict.
Exit 1 means something changed. Report it without discarding anyone's work. Exit 2 means no
proof, including unsupported submodules. Use another verified comparison or report the gap.
Matching endpoints cannot prove that ignored files or external systems stayed unchanged.
