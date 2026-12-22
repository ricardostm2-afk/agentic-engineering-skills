import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { report } from '../evals/decision-report.mjs';

const path = 'reports/2.6.0/';
const data = readFileSync(path + 'observations.jsonl', 'utf8')
  .trim()
  .split('\n')
  .map((l) => JSON.parse(l));
test('version report regenerates from complete public measurements', () => {
  assert.equal(report(data), readFileSync(path + 'README.md', 'utf8'));
  assert.throws(() => report(data.slice(1)), /missing/);
  assert.throws(() => report([...data, data[0]]), /duplicate/);
});
test('report rejects transcript fields, bad grades, mismatched prompts and empty usage', () => {
  for (const patch of [
    { text: 'private' },
    { task: 'true' },
    { task: true, scope: true, proof: true, calls: 1 },
    { scope: true, calls: null },
    { tokens: 0 },
    { elapsedMs: -2 },
    { promptHash: 'a'.repeat(64) },
  ]) {
    const rows = data.map((row, i) => (i === 0 ? { ...row, ...patch } : row));
    assert.throws(() => report(rows));
  }
});

test('the published package matches its measured prompts, or refuses to replay unmeasured ones', async () => {
  const { existsSync } = await import('node:fs');
  if (!existsSync('.agentic-export.json')) return; // also exercised by the generated package suite
  const { prompt, reviewedBatch } = await import('../evals/decisions.mjs');
  // The report belongs to the release it names. A later release changes the skills, has no rows here
  // and stays blocked from live replay until its own prompts are reviewed and recorded.
  const release = JSON.parse(readFileSync('plugin.json', 'utf8')).version;
  if (!data.some((r) => r.version === release)) {
    for (const id of ['fix', 'label', 'same'])
      assert.throws(() => reviewedBatch('.', 'claude', 'en', 'main', id), /unreviewed prompt/);
    return;
  }
  for (const host of ['claude', 'codex']) for (const locale of ['en', 'pt-PT'])
    for (const variant of ['main', 'reserve']) assert.equal(reviewedBatch('.', host, locale, variant).length, 7);
  const { createHash } = await import('node:crypto');
  const names = {
    diagnose: 'fix',
    fix: 'fix',
    label: 'feature',
    access: 'feature',
    same: 'implement',
    changed: 'implement',
  };
  for (const row of data.filter((r) => r.version === release)) {
    const card = names[row.id] ? readFileSync('skills/agentic-' + names[row.id] + '/SKILL.md', 'utf8') : '';
    const input = prompt(row.id, row.locale, row.variant, card);
    assert.equal(createHash('sha256').update(input).digest('hex'), row.promptHash);
  }
});
