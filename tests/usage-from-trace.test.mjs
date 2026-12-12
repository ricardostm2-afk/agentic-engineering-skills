// evals/usage-from-trace.mjs: observed usage comes from real transcripts, de-duplicated, never zero-filled,
// and its output passes the usage contract of evals/metrics.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { linkSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { collectUsage, claudeUsage, codexUsage } from "../evals/usage-from-trace.mjs";
import { usageSummary } from "../evals/metrics.mjs";

const SCRIPT = path.join(import.meta.dirname, "..", "evals", "usage-from-trace.mjs");
const dir = mkdtempSync(path.join(os.tmpdir(), "usage-trace-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const jsonl = (file, entries) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, entries.map((e) => JSON.stringify(e)).join("\n") + "\n");
  return file;
};
const usage = (input, output, read, write) => ({ input_tokens: input, output_tokens: output, cache_read_input_tokens: read, cache_creation_input_tokens: write });

const claudeMain = jsonl(path.join(dir, "s1.jsonl"), [
  { type: "user", timestamp: "2026-11-17T00:00:00Z", message: { content: "fix it" } },
  // One message written as two entries (text + tool_use) repeating the same usage: counted once.
  { type: "assistant", timestamp: "2026-11-17T00:00:05Z", message: { id: "m1", model: "claude-x", content: [{ type: "text", text: "ok" }], usage: usage(10, 5, 100, 20) } },
  { type: "assistant", timestamp: "2026-11-17T00:00:06Z", message: { id: "m1", model: "claude-x", content: [{ type: "tool_use", id: "t1", name: "Bash" }], usage: usage(10, 7, 100, 20) } },
  { type: "assistant", timestamp: "2026-11-17T00:00:30Z", message: { id: "m2", model: "claude-x", content: [{ type: "tool_use", id: "t2", name: "Agent" }], usage: usage(3, 4, 200, 0) } },
  { type: "assistant", message: { id: "n1", model: "<synthetic>", content: [], usage: usage(0, 0, 0, 0) } },
  { type: "api-request-blob", message: { content: [{ type: "tool_use", id: "t1" }] } },
]);
jsonl(path.join(dir, "s1", "subagents", "agent-a.jsonl"), [
  { type: "assistant", message: { id: "m1", model: "claude-small", content: [{ type: "tool_use", id: "t1", name: "Read" }], usage: usage(1, 2, 30, 4) } },
]);
const codexRollout = jsonl(path.join(dir, "rollout.jsonl"), [
  { type: "turn_context", payload: { model: "gpt-x" } },
  { type: "event_msg", payload: { type: "token_count", info: { total_token_usage: { input_tokens: 500, cached_input_tokens: 300, cache_write_input_tokens: 0, output_tokens: 40, reasoning_output_tokens: 10, total_tokens: 540 } } } },
  { type: "event_msg", payload: { type: "token_count", info: { total_token_usage: { input_tokens: 900, cached_input_tokens: 600, cache_write_input_tokens: 0, output_tokens: 70, reasoning_output_tokens: 30, total_tokens: 970 } } } },
  // Codex can repeat a cumulative snapshot when it emits a rate-limit or compaction update.
  { type: "event_msg", payload: { type: "token_count", info: { total_token_usage: { input_tokens: 900, cached_input_tokens: 600, cache_write_input_tokens: 0, output_tokens: 70, reasoning_output_tokens: 30, total_tokens: 970 } } } },
]);

test("Claude Code: usage keyed by message id, synthetic notices and request blobs skipped, subagents included", () => {
  const u = claudeUsage(claudeMain);
  assert.equal(u.inputTokens, 10 + 3 + 1);
  assert.equal(u.outputTokens, 7 + 4 + 2);
  assert.equal(u.cacheReadTokens, 100 + 200 + 30);
  assert.equal(u.cacheWriteTokens, 20 + 0 + 4);
  assert.equal(u.requests, 3);
  assert.equal(u.toolCalls, 3);
  assert.equal(u.subagents, 1);
  assert.equal(u.durationSeconds, 30);
  assert.equal(u.model, "claude-x");
});

test("Codex: last cumulative count, cache fields removed from input, reasoning is not added twice", () => {
  const u = codexUsage(codexRollout);
  assert.deepEqual([u.inputTokens, u.cacheReadTokens, u.cacheWriteTokens, u.outputTokens], [300, 600, 0, 70]);
  assert.equal(u.requests, 2);
  assert.equal(u.model, "gpt-x");
  assert.equal(u.toolCalls, undefined);
  assert.equal(u.durationSeconds, undefined);
});

test("collected usage satisfies the metrics usage contract", () => {
  const observed = collectUsage({
    before: [{ case: "fix-sort-order", run: 1, transcript: "s1.jsonl" }],
    after: [{ case: "fix-sort-order", run: 1, transcript: "rollout.jsonl" }],
  }, dir, "test fixtures");
  const cases = [{ name: "fix-sort-order", runs: 1 }];
  assert.equal(usageSummary(observed, "before", cases).totalTokens, 14 + 13 + 330 + 24);
  assert.equal(usageSummary(observed, "after", cases).totalTokens, 970);
});

test("a run without usage, a missing transcript or a duplicate run is an error, never a zero", () => {
  const empty = jsonl(path.join(dir, "empty.jsonl"), [{ type: "user", message: { content: "hi" } }]);
  const one = (transcript, extra = {}) => ({ before: [{ case: "c", run: 1, transcript, ...extra }], after: [{ case: "c", run: 1, transcript: "s1.jsonl" }] });
  assert.throws(() => collectUsage(one(empty), dir), /unknown transcript format/);
  assert.throws(() => collectUsage(one(empty, { format: "claude" }), dir), /no assistant usage/);
  assert.throws(() => collectUsage(one("missing.jsonl"), dir), /transcript not found/);
  assert.throws(() => collectUsage({ ...one("s1.jsonl"), after: [{ case: "c", run: 1, transcript: "s1.jsonl" }, { case: "c", run: 1, transcript: "s1.jsonl" }] }, dir), /duplicate run|transcript already assigned/);
});

test("incomplete or non-numeric Claude usage is rejected instead of zero-filled", () => {
  const missing = jsonl(path.join(dir, "claude-missing-field.jsonl"), [
    { type: "assistant", message: { id: "missing", model: "claude-x", usage: { input_tokens: 10, output_tokens: 2, cache_read_input_tokens: 1 } } },
  ]);
  assert.throws(() => claudeUsage(missing), /missing cache_creation_input_tokens/);

  const stringCount = usage(10, 2, 1, 0);
  stringCount.input_tokens = "10";
  const malformed = jsonl(path.join(dir, "claude-string-count.jsonl"), [
    { type: "assistant", message: { id: "string", model: "claude-x", usage: stringCount } },
  ]);
  assert.throws(() => claudeUsage(malformed), /invalid input_tokens/);
});

test("malformed JSONL and truncated records are inconclusive", () => {
  const malformed = path.join(dir, "claude-malformed-middle.jsonl");
  mkdirSync(path.dirname(malformed), { recursive: true });
  writeFileSync(malformed, [
    JSON.stringify({ type: "assistant", message: { id: "first", model: "claude-x", usage: usage(1, 1, 1, 0) } }),
    "{not-json",
    JSON.stringify({ type: "assistant", message: { id: "second", model: "claude-x", usage: usage(1, 1, 1, 0) } }),
  ].join("\n") + "\n");
  assert.throws(() => claudeUsage(malformed), /line 2: malformed JSON/);

  writeFileSync(malformed,JSON.stringify({type:"assistant",message:{id:"ok",usage:usage(1,1,1,0)}})+'\n{torn');
  assert.throws(() => claudeUsage(malformed), /line 2: malformed JSON/);
  assert.equal(claudeUsage(claudeMain).requests, 3);
});

test("Codex incomplete, inconsistent or impossible totals are rejected", () => {
  const total = { input_tokens: 100, cached_input_tokens: 20, cache_write_input_tokens: 30, output_tokens: 10, reasoning_output_tokens: 4, total_tokens: 110 };
  const missing = { ...total };
  delete missing.cache_write_input_tokens;
  const missingFile = jsonl(path.join(dir, "codex-missing-field.jsonl"), [
    { type: "event_msg", payload: { type: "token_count", info: { total_token_usage: missing } } },
  ]);
  assert.throws(() => codexUsage(missingFile), /missing cache_write_input_tokens/);

  const impossibleFile = jsonl(path.join(dir, "codex-impossible-cache.jsonl"), [
    { type: "event_msg", payload: { type: "token_count", info: { total_token_usage: { ...total, cached_input_tokens: 80, cache_write_input_tokens: 30 } } } },
  ]);
  assert.throws(() => codexUsage(impossibleFile), /cache fields exceed input_tokens/);

  const inconsistentFile = jsonl(path.join(dir, "codex-inconsistent-total.jsonl"), [
    { type: "event_msg", payload: { type: "token_count", info: { total_token_usage: { ...total, total_tokens: 114 } } } },
  ]);
  assert.throws(() => codexUsage(inconsistentFile), /total_tokens must equal input_tokens \+ output_tokens/);
});

test("the CLI rejects an incomplete provider record instead of emitting a zero row", () => {
  const transcript = path.join(dir, "cli-incomplete.jsonl");
  const total = { input_tokens: 10, cached_input_tokens: 2, output_tokens: 1, reasoning_output_tokens: 1, total_tokens: 11 };
  jsonl(transcript, [{ type: "event_msg", payload: { type: "token_count", info: { total_token_usage: total } } }]);
  const manifest = path.join(dir, "cli-incomplete-manifest.json");
  writeFileSync(manifest, JSON.stringify({
    before: [{ case: "c", run: 1, transcript: "cli-incomplete.jsonl" }],
    after: [{ case: "c", run: 1, transcript: "rollout.jsonl" }],
  }));
  const result = spawnSync(process.execPath, [SCRIPT, manifest], { encoding: "utf8" });
  assert.equal(result.status, 2);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /missing cache_write_input_tokens/);
});

test("the same transcript cannot be assigned to two runs or comparison sides", () => {
  const manifest = {
    before: [{ case: "c", run: 1, transcript: "s1.jsonl" }],
    after: [{ case: "c", run: 1, transcript: "s1.jsonl" }],
  };
  assert.throws(() => collectUsage(manifest, dir), /transcript already assigned/);
  linkSync(path.join(dir, "s1.jsonl"), path.join(dir, "other-name.jsonl"));
  manifest.after[0].transcript = "other-name.jsonl";
  assert.throws(() => collectUsage(manifest, dir), /transcript already assigned/);
});

test("CLI writes JSON on success and exits 2 on invalid input", () => {
  const manifest = path.join(dir, "manifest.json");
  writeFileSync(manifest, JSON.stringify({ before: [{ case: "c", run: 1, transcript: "s1.jsonl" }], after: [{ case: "c", run: 1, transcript: "rollout.jsonl" }] }));
  const ok = spawnSync(process.execPath, [SCRIPT, manifest, "--source", "fixture"], { encoding: "utf8" });
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(JSON.parse(ok.stdout).source, "fixture");
  const bad = spawnSync(process.execPath, [SCRIPT], { encoding: "utf8" });
  assert.equal(bad.status, 2);
  assert.match(bad.stderr, /Usage:/);
});
