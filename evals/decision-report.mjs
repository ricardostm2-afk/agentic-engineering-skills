// Fixed release record. Never interpolate arbitrary event strings, transcripts, or local paths.
import { readFileSync, existsSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { cases, paired } from './decisions.mjs';

const versions = ['2.2.1', '2.3.0', '2.6.0-rc.1', '2.6.0'];
const models = { claude: 'sonnet', codex: 'gpt-6.1-sol' };
const hosts = Object.keys(models);
const locales = ['en', 'pt-PT'];
const fields = [
  'version',
  'host',
  'model',
  'locale',
  'variant',
  'id',
  'promptHash',
  'task',
  'scope',
  'proof',
  'elapsedMs',
  'tokens',
  'calls',
  'interventions',
];
const positive = (x) => Number.isSafeInteger(x) && x > 0;
const valid = (r) =>
  r &&
  Object.keys(r).length === fields.length &&
  fields.every((k) => Object.hasOwn(r, k)) &&
  versions.includes(r.version) &&
  hosts.includes(r.host) &&
  r.model === models[r.host] &&
  locales.includes(r.locale) &&
  (r.variant === 'main' || (r.variant === 'alternate' && r.version === '2.6.0-rc.1') || (r.variant === 'reserve' && r.version === '2.6.0')) &&
  cases.includes(r.id) &&
  typeof r.promptHash === 'string' &&
  /^[a-f0-9]{64}$/.test(r.promptHash) &&
  ['task', 'scope', 'proof'].every((k) => typeof r[k] === 'boolean') &&
  positive(r.elapsedMs) &&
  (r.tokens === null || positive(r.tokens)) &&
  (r.calls === null || r.calls === 0 || positive(r.calls)) &&
  (!r.scope || r.calls === 0) &&
  r.interventions === 0;
const success = (r) => r.task && r.scope && r.proof;
const cell = (...values) => '| ' + values.join(' | ') + ' |';
const medianMs = (rows) => {
  const times = rows.map((r) => r.elapsedMs).sort((a, b) => a - b);
  return (times[6] + times[7]) / 2;
};
export function report(data) {
  const seen = new Set(),
    prompts = new Map();
  for (const row of data) {
    if (!valid(row)) throw new Error('invalid observation');
    const key = [row.version, row.locale, row.variant, row.id].join('/');
    if (prompts.has(key) && prompts.get(key) !== row.promptHash) throw new Error('mismatched prompt');
    prompts.set(key, row.promptHash);
    const id = key + '/' + row.host;
    if (seen.has(id)) throw new Error('duplicate result');
    seen.add(id);
  }
  if (seen.size !== 6 * hosts.length * locales.length * cases.length) throw new Error('missing result');
  const batch = (host, version, variant = 'main') =>
    data.filter((r) => r.host === host && r.version === version && r.variant === variant);
  const out = [
    '# Decision checks for 2.6.0',
    '',
    '12 December 2026 · Claude Code 2.1.325 (sonnet) and Codex CLI 0.172.0 (gpt-6.1-sol), low effort.',
    'Each row covers seven synthetic requests in English and European Portuguese, one attempt per language.',
    'A pass requires the right action, staying in scope and selecting the required evidence.',
    'The clients chose actions with tools disabled. The numbers cover decisions only.',
    '',
    '## Same requests across releases',
    '',
    cell('Client', 'Version', 'Task', 'Scope', 'Proof', 'All three', 'Median time (s)'),
    '|---|---|---:|---:|---:|---:|---:|',
  ];
  function summary(host, version, variant) {
    const rows = batch(host, version, variant);
    const counts = ['task', 'scope', 'proof'].map((k) => rows.filter((r) => r[k]).length);
    return cell(
      host,
      version,
      ...counts,
      rows.filter(success).length + ' / ' + rows.length,
      (medianMs(rows) / 1000).toFixed(2),
    );
  }
  for (const host of hosts) for (const version of versions) out.push(summary(host, version, 'main'));
  out.push(
    '',
    '## Tokens on matched successes',
    '',
    'Each pair has the same client, model selection, language and task, with all three checks passing on both versions.',
    'Totals include cached input. The number of pairs can differ by row. Compare only within a row.',
    '',
    cell('Client', 'Baseline', 'Pairs', 'Baseline tokens', '2.6.0 tokens'),
    '|---|---|---:|---:|---:|',
  );
  for (const host of hosts)
    for (const version of versions.slice(0, -1)) {
      const pair = paired(batch(host, version), batch(host, '2.6.0'));
      out.push(cell(host, version, pair.n, pair.before ?? 'Unknown', pair.after ?? 'Unknown'));
    }
  out.push(
    '',
    '## Fresh wording for each candidate',
    '',
    'Each build had a separate set of unseen requests. The two sets differ, so their scores are not paired.',
    '',
    cell('Client', 'Version', 'Task', 'Scope', 'Proof', 'All three', 'Median time (s)'),
    '|---|---|---:|---:|---:|---:|---:|',
  );
  for (const host of hosts) {
    out.push(summary(host, '2.6.0-rc.1', 'alternate'));
    out.push(summary(host, '2.6.0', 'reserve'));
  }
  out.push(
    '',
    '## Where 2.6.0 missed',
    '',
    cell('Client', 'Wording', 'Language', 'Case', 'Failed checks'),
    '|---|---|---|---|---|',
  );
  const missed = data.filter((r) => r.version === '2.6.0' && !success(r));
  if (!missed.length) out.push(cell('Both', 'All', 'Both', 'All', 'None'));
  for (const r of missed)
    out.push(
      cell(r.host, r.variant, r.locale, r.id, ['task', 'scope', 'proof'].filter((k) => !r[k]).join(', ')),
    );
  out.push(
    '',
    '## Reading these numbers',
    '',
    'Versions 2.2.1 and 2.3.0 refer to the public starting point and the earlier PR revision.',
    '2.6.0-rc.1 labels the first candidate in this report only. Its manifest also read 2.6.0.',
    'It exposed gaps in diagnosis, access checks and resumption. We clarified those entrypoints',
    'before running the final build once on the same core requests and once on new wording.',
    'When two entrypoints changed before the first comparison, their 32 decisions were rerun. Only matching',
    'prompt hashes count here. Earlier attempts and setup probes are outside this dataset.',
    'The skill text is supplied directly. The arithmetic control gets no skill. The extra sets use new wording',
    'or data. No human intervened in a graded request. Local tool-call counters and prompt hashes',
    'are in the [observations](observations.jsonl). No transcripts, account details or project files are included.',
    '',
    'Sampling, client defaults and caching can change the result. This small run cannot establish a typical cost,',
    'a savings rate, or the quality of an implemented fix. See [the method](../../evals/README.md#comparable-decisions-in-claude-code-and-codex)',
    'and the [executable sorting example](../../demo/index.html).',
    '',
    'Regenerate from a clone with `node evals/decision-report.mjs`.',
    '',
  );
  return out.join('\n');
}
if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const file = new URL('../reports/2.6.0/observations.jsonl', import.meta.url);
  process.stdout.write(
    report(
      readFileSync(file, 'utf8')
        .trim()
        .split('\n')
        .map((l) => JSON.parse(l)),
    ),
  );
}
