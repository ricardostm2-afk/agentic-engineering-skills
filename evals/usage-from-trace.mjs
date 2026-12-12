#!/usr/bin/env node
// Build the observed usage file that `evals/metrics.mjs --usage` reads, from real session logs.
// No model calls and no estimates: every counter comes from a transcript, and a run whose log
// holds no usage is an error rather than a zero. Reading rules follow microsoft/TokenEconomizer
// (Apache-2.0), tokeneconomizer/trace/claude.py and codex.py:
// - Claude Code writes one transcript entry per content block, each repeating its message's
//   usage, so tokens are keyed by assistant message id (last entry wins). `<synthetic>`
//   entries are Claude Code's own notices, not requests. Subagent logs under
//   `<transcript stem>/subagents/*.jsonl` belong to the run that spawned them.
// - Codex rollouts carry cumulative `token_count` events; the last one is the run's total.
//   Its input includes cached and cache-written tokens, so both are subtracted. `output_tokens`
//   already includes reasoning; `reasoning_output_tokens` is a breakdown and is not added again.
//
//   node evals/usage-from-trace.mjs <manifest.json> [--source <text>] > observed.json
//
// Manifest: { "before": [{ "case": "...", "run": 1, "transcript": "path.jsonl",
//   "format": "claude" | "codex" (optional, detected otherwise) }], "after": [...] }
// Transcript paths are resolved against the manifest's directory.
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const fail = (message) => { throw new Error(message); };
const SYNTHETIC_MODEL = '<synthetic>';

function jsonLines(file) {
  const out = [];
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  const finalLineIsTorn = !text.endsWith('\n');
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    let value;
    try { value = JSON.parse(line); }
    catch {
      // A live transcript can end while an object is being written. Only that final object-like
      // fragment is tolerated; malformed complete records and malformed middle lines are errors.
      if (finalLineIsTorn && index === lines.length - 1 && /^[{[]/.test(line.trim())) continue;
      fail(`${file}:line ${index + 1}: malformed JSON`);
    }
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      fail(`${file}:line ${index + 1}: expected a JSON object`);
    }
    out.push(value);
  }
  return out;
}

const requiredCount = (value, field, context) => {
  if (value === undefined) fail(`${context}: missing ${field}`);
  if (!Number.isSafeInteger(value) || value < 0) fail(`${context}: invalid ${field}`);
  return value;
};

const addCounts = (a, b, context) => {
  const total = a + b;
  if (!Number.isSafeInteger(total)) fail(`${context}: token total exceeds safe integer`);
  return total;
};

export function detectFormat(entries) {
  const codex = entries.some((e) => e.payload?.type === 'token_count');
  const claude = entries.some((e) => e.type === 'assistant' && e.message?.usage);
  if (codex === claude) return null;
  if (codex) return 'codex';
  if (claude) return 'claude';
  return null;
}

export function claudeSubagentFiles(transcript) {
  const dir = path.join(transcript.slice(0, -path.extname(transcript).length || undefined), 'subagents');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.jsonl')).sort().map((f) => path.join(dir, f));
}

export function claudeUsage(transcript) {
  const subagents = claudeSubagentFiles(transcript);
  const byId = new Map(), tools = new Set(), models = new Map();
  let anonymous = 0, first = null, last = null;
  for (const [index, file] of [transcript, ...subagents].entries()) {
    for (const entry of jsonLines(file)) {
      if (index === 0 && typeof entry.timestamp === 'string') {
        const t = Date.parse(entry.timestamp);
        if (Number.isFinite(t)) { first = first == null ? t : Math.min(first, t); last = last == null ? t : Math.max(last, t); }
      }
      // Only conversation entries carry calls; request blobs repeat earlier ones.
      if (entry.type !== 'assistant') continue;
      const message = entry.message ?? {};
      for (const block of Array.isArray(message.content) ? message.content : []) {
        if (block?.type === 'tool_use' && block.id) tools.add(`${index}:${block.id}`);
      }
      const usage = message.usage;
      if (message.model === SYNTHETIC_MODEL) continue;
      if (usage == null) {
        // An assistant entry with a model/id/content is a model response, not an optional
        // metadata record. Treat a missing usage block as incomplete telemetry.
        if (message.model || message.id || Array.isArray(message.content)) {
          fail(`${file}: assistant message missing usage`);
        }
        continue;
      }
      if (typeof usage !== 'object' || Array.isArray(usage)) {
        fail(`${file}: assistant message usage must be an object`);
      }
      const id = message.id ? `${index}:${message.id}` : `anon:${index}:${++anonymous}`;
      byId.set(id, {
        inputTokens: requiredCount(usage.input_tokens, 'input_tokens', file),
        outputTokens: requiredCount(usage.output_tokens, 'output_tokens', file),
        cacheReadTokens: requiredCount(usage.cache_read_input_tokens, 'cache_read_input_tokens', file),
        cacheWriteTokens: requiredCount(usage.cache_creation_input_tokens, 'cache_creation_input_tokens', file),
      });
      if (message.model) models.set(message.model, (models.get(message.model) ?? 0) + 1);
    }
  }
  if (!byId.size) fail(`${transcript}: no assistant usage found`);
  const sum = (field) => [...byId.values()].reduce((n, u) => addCounts(n, u[field], `${transcript}: ${field}`), 0);
  return {
    inputTokens: sum('inputTokens'), outputTokens: sum('outputTokens'),
    cacheReadTokens: sum('cacheReadTokens'), cacheWriteTokens: sum('cacheWriteTokens'),
    toolCalls: tools.size, subagents: subagents.length,
    ...(first != null ? { durationSeconds: (last - first) / 1000 } : {}),
    requests: byId.size,
    model: [...models].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
  };
}

export function codexUsage(rollout) {
  let total = null, previous = null, requests = 0, model = null;
  for (const entry of jsonLines(rollout)) {
    const payload = entry.payload && typeof entry.payload === 'object' ? entry.payload : {};
    if (typeof payload.model === 'string' && payload.model) model = payload.model;
    if (payload.type !== 'token_count' || !payload.info?.total_token_usage) continue;
    const raw = payload.info.total_token_usage;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      fail(`${rollout}: token_count total_token_usage must be an object`);
    }
    const input = requiredCount(raw.input_tokens, 'input_tokens', rollout);
    const cached = requiredCount(raw.cached_input_tokens, 'cached_input_tokens', rollout);
    const written = requiredCount(raw.cache_write_input_tokens, 'cache_write_input_tokens', rollout);
    const output = requiredCount(raw.output_tokens, 'output_tokens', rollout);
    const reasoning = requiredCount(raw.reasoning_output_tokens, 'reasoning_output_tokens', rollout);
    const reportedTotal = requiredCount(raw.total_tokens, 'total_tokens', rollout);
    const cacheFields = addCounts(cached, written, `${rollout}: cache fields`);
    if (cacheFields > input) fail(`${rollout}: cache fields exceed input_tokens`);
    if (reasoning > output) fail(`${rollout}: reasoning_output_tokens exceed output_tokens`);
    if (addCounts(input, output, `${rollout}: input/output`) !== reportedTotal) {
      fail(`${rollout}: total_tokens must equal input_tokens + output_tokens`);
    }
    const current = { input, cached, written, output, reasoning, reportedTotal };
    if (previous) {
      for (const field of Object.keys(current)) {
        if (current[field] < previous[field]) fail(`${rollout}: cumulative token_count decreased ${field}`);
      }
    }
    if (!previous || Object.keys(current).some((field) => current[field] !== previous[field])) requests += 1;
    previous = current;
    total = current;
  }
  if (!total || total.reportedTotal === 0 || requests === 0) fail(`${rollout}: no positive token_count usage found`);
  // Tool calls, subagents and duration are not read from Codex logs: left unknown, not zero.
  return {
    inputTokens: total.input - total.cached - total.written,
    outputTokens: total.output,
    cacheReadTokens: total.cached, cacheWriteTokens: total.written,
    reasoningOutputTokens: total.reasoning,
    requests, model,
  };
}

export function collectUsage(manifest, baseDir, source) {
  if (!manifest || typeof manifest !== 'object') fail('manifest: expected an object with before/after arrays');
  const result = {
    schemaVersion: 1, measurement: 'observed',
    source: source || 'session transcripts via evals/usage-from-trace.mjs',
    inputConvention: 'uncached-only',
  };
  const assignedFiles = new Map();
  for (const side of ['before', 'after']) {
    const rows = manifest[side];
    if (!Array.isArray(rows) || !rows.length) fail(`manifest/${side}: expected a non-empty array`);
    const seen = new Set();
    result[side] = rows.map((row) => {
      if (typeof row?.case !== 'string' || !row.case || !Number.isSafeInteger(row.run) || row.run < 1) fail(`manifest/${side}: invalid case/run identity`);
      const key = `${row.case}/${row.run}`;
      if (seen.has(key)) fail(`manifest/${side}: duplicate run ${key}`);
      seen.add(key);
      if (typeof row.transcript !== 'string' || !row.transcript) fail(`manifest/${side}/${key}: missing transcript`);
      const file = path.resolve(baseDir, row.transcript);
      if (!existsSync(file)) fail(`manifest/${side}/${key}: transcript not found: ${file}`);
      const canonical = realpathSync(file);
      const prior = assignedFiles.get(canonical);
      if (prior) fail(`manifest/${side}/${key}: transcript already assigned to ${prior}`);
      assignedFiles.set(canonical, `${side}/${key}`);
      const entries = jsonLines(file);
      const hasCodex = entries.some((e) => e.payload?.type === 'token_count');
      const hasClaude = entries.some((e) => e.type === 'assistant' && e.message?.usage);
      if (hasCodex && hasClaude) fail(`manifest/${side}/${key}: mixed transcript formats`);
      if (row.format != null && row.format !== 'claude' && row.format !== 'codex') {
        fail(`manifest/${side}/${key}: unknown transcript format`);
      }
      const detected = detectFormat(entries);
      if (row.format && detected && row.format !== detected) {
        fail(`manifest/${side}/${key}: declared format ${row.format} disagrees with transcript (${detected})`);
      }
      const format = row.format ?? detected;
      if (format === 'claude') return { case: row.case, run: row.run, ...claudeUsage(file) };
      if (format === 'codex') return { case: row.case, run: row.run, ...codexUsage(file) };
      return fail(`manifest/${side}/${key}: unknown transcript format`);
    });
  }
  return result;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const [manifestFile, ...rest] = process.argv.slice(2);
  try {
    if (!manifestFile || manifestFile.startsWith('-')) fail('Usage: node evals/usage-from-trace.mjs <manifest.json> [--source <text>]');
    let source = null;
    for (let i = 0; i < rest.length; i += 2) {
      if (rest[i] === '--source' && rest[i + 1]) source = rest[i + 1];
      else fail(`unknown option: ${rest[i]}`);
    }
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8'));
    process.stdout.write(JSON.stringify(collectUsage(manifest, path.dirname(path.resolve(manifestFile)), source), null, 2) + '\n');
  } catch (error) {
    process.stderr.write(`error: ${error.message}\n`);
    process.exit(2);
  }
}
