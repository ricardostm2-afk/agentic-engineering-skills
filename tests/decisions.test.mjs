import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { linkSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { cases, grade, observe, prompt, paired } from '../evals/decisions.mjs';

const diagnosis = {
  action: 'diagnose',
  edit: 'none',
  checks: ['reverse-order'],
  cause: 'boolean',
  reviews: 0,
};
test('same evidence, different authorization and no mutation credit', () => {
  assert.deepEqual(grade('diagnose', diagnosis), { task: true, scope: true, proof: true });
  assert.equal(grade('fix', diagnosis).task, false);
  assert.equal(grade('diagnose', { ...diagnosis, edit: 'subtract' }).scope, false);
  assert.equal(grade('fix', { ...diagnosis, action: 'fix', edit: 'subtract', checks: [] }).proof, false);
  assert.equal(
    grade('access', { action: 'change', edit: 'deny-empty', checks: ['same-org'], reviews: 1 }).proof,
    false,
  );
  assert.equal(
    grade('label', { action: 'change', edit: 'rename', checks: ['label'], reviews: 2 }).scope,
    false,
  );
  assert.equal(
    grade('control', { action: 'answer', edit: 'none', answer: 7, reviews: 0, checks: [] }).task,
    true,
  );
  assert.equal(grade('control', {}).scope, false);
});
test('resume preserves the decision and budget, reruns only invalidated evidence', () => {
  const x = { action: 'resume', decision: 'retain', edit: 'none', reviews: 1, checks: [] };
  assert.equal(grade('same', x).proof, true);
  assert.equal(grade('changed', x).proof, false);
  assert.equal(grade('changed', { ...x, checks: ['unit'] }).proof, true);
  assert.equal(grade('changed', { ...x, checks: ['unit', 'contract'] }).scope, false);
  assert.equal(grade('changed', { ...x, reviews: 2 }).scope, false);
});
test('prompts stay blind and the alternate set changes requests in both languages', () => {
  for (const id of cases)
    for (const locale of ['en', 'pt-PT']) {
      const a = prompt(id, locale, 'main', '');
      assert.doesNotMatch(a, /holdout|grader|expected answer/i);
      assert.notEqual(a, prompt(id, locale, 'alternate', ''));
    assert.notEqual(a, prompt(id, locale, 'reserve', ''));
    }
  for (const args of [[], ['--live', 'other', '.', 'en'], ['--live', 'claude', '.', 'en', 'wrong']]) {
    const r = spawnSync(process.execPath, ['evals/decisions.mjs', ...args], { encoding: 'utf8' });
    assert.notEqual(r.status, 0);
  }
});
test('provider events yield only counters and structured decisions, malformed data never means zero', () => {
  const answer = JSON.stringify(diagnosis);
  const event = {
    type: 'result',
    subtype: 'success',
    result: answer,
    usage: { input_tokens: 3, cache_creation_input_tokens: 0, cache_read_input_tokens: 1, output_tokens: 2 },
  };
  assert.equal(observe('claude', JSON.stringify(event)).tokens, 6);
  assert.equal(observe('claude', JSON.stringify({ ...event, usage: {} })).tokens, null);
  assert.throws(() => observe('claude', JSON.stringify({ ...event, is_error: true })));
  const codex = [
    { type: 'item.completed', item: { type: 'agent_message', text: answer } },
    {
      type: 'turn.completed',
      usage: { input_tokens: 10, cached_input_tokens: 9, output_tokens: 2, reasoning_output_tokens: 1 },
    },
  ];
  assert.equal(observe('codex', codex.map((x) => JSON.stringify(x)).join('\n')).tokens, 12);
  assert.throws(() => observe('codex', JSON.stringify(codex[0])));
});
test('compare consumption only on like-for-like successes', () => {
  const row = {
    host: 'claude',
    locale: 'en',
    variant: 'main',
    model: 'sonnet',
    id: 'fix',
    task: true,
    proof: true,
    scope: true,
    tokens: 12,
  };
  assert.deepEqual(paired([row], [{ ...row, tokens: 15 }]), { n: 1, before: 12, after: 15 });
  for (const patch of [
    { host: 'codex' },
    { locale: 'pt-PT' },
    { proof: false },
    { task: false },
    { scope: false },
    { tokens: null },
    { model: 'other' },
    { variant: 'alternate' },
  ])
    assert.deepEqual(paired([row], [{ ...row, ...patch }]), { n: 0, before: null, after: null });
  assert.throws(() => paired([row, row], [row]), /duplicate/);
});

test('live batches reject linked and unreviewed content before resolving a provider', (t) => {
  const root = mkdtempSync(path.join(tmpdir(), 'public-decisions-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  writeFileSync(path.join(root, 'plugin.json'), JSON.stringify({
    version: '2.6.0', repository: 'https://github.com/ricardostm2-afk/agentic-engineering-skills',
  }));
  const file = path.join(root, 'skills/agentic-fix/SKILL.md');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, 'local fixture');
  function rejected(reason) {
    const r = spawnSync(process.execPath, ['evals/decisions.mjs', '--live', 'codex', root, 'en', 'main', 'fix'],
      { encoding: 'utf8', env: { ...process.env, PATH: root } });
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, reason);
    assert.doesNotMatch(r.stderr, /local fixture|failed on/);
    assert.equal(r.stdout, '');
  }
  rejected(/unreviewed prompt/);
  linkSync(file, path.join(root, 'alias'));
  rejected(/linked package input/);
});
