# Cross-session resumption

Use this packet when work crosses a sitting, worktree or host (including Claude ↔ Codex). It
carries decisions; it does not turn an old report into proof. Keep it beside the existing plan or
decision trail, and record only safe identifiers and hashes.

## Packet

```json
{
  "schemaVersion": 1,
  "session": {"provider": "claude"},
  "environment": "<runtime and toolchain fingerprint>",
  "treeSha": "<full commit SHA>",
  "inputs": [{"path": "package-lock.json", "sha256": "<SHA-256>"}],
  "decisions": [{"ts": "<ISO-8601>", "phase": "<phase>", "decision": "<choice>", "why": "<reason>", "evidence": "<safe pointer>", "result": "<state>"}],
  "evidence": [{"id": "<check>", "status": "pass", "treeSha": "<full commit SHA>", "inputPaths": ["<complete dependency path>"], "inputFingerprint": "<fingerprint>", "command": "<exact command>"}],
  "review": {"limit": 3, "used": 1}
}
```

Include every relevant input, especially lockfiles, configuration and fixtures. An evidence item's
`inputPaths` must be its complete dependency boundary; omit it only for conservative whole-packet
proof. Paths are relative;
`sha256` values are the bytes' fingerprints. Do not put credentials, environment values or raw
logs in the packet. `decisions` follow `<agentic-feature>/references/decision-trail.md` and remain
append-only; a `start` row names the session that inherited the packet.

## Check before continuing

Call `scripts/resume-check.mjs`'s pure `assessResume(packet, current)` with the current provider,
tree SHA, input list, environment fingerprint, a commands object keyed by check ID and requested
new review calls. Missing or changed commands and environment fingerprints require fresh proof.
Use `fingerprintInputs(inputs)` when recording
an evidence item, passing exactly its declared inputs. Recheck the full integration state after merge. `resume` means every listed proof still matches. `rerun` carries the decisions
but requires affected proof again. `blocked` means the packet or budget is malformed/exhausted.

A changed tree, input or lockfile invalidates the affected evidence; never accept a whole packet
because one check is still green. The returned `review.remaining` is cumulative across sessions;
do not reset it when switching hosts. This helper never reads the filesystem or environment and
never authorizes migration, rollback, deploy or another effect.
