import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { prepare, score } from './lesson-cases.mjs';

function example(t) {
  const cwd = mkdtempSync(path.join(tmpdir(), 'lessons-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      'git',
      ['-c', 'user.name=Tester', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', ...args],
      { cwd, encoding: 'utf8' },
    ).trim();
  git('init', '-q');
  const commit = (line) => {
    writeFileSync(path.join(cwd, 'count.txt'), 'constant\n' + line + '\n');
    git('add', 'count.txt');
    git('commit', '-qm', 'fixture');
    return git('rev-parse', 'HEAD');
  };
  const base = commit('zero'),
    sha = commit('two'),
    fix = commit('one');
  const lesson = {
    id: 'escaped-secret',
    date: '2020-03-01',
    base,
    sha,
    confirmed: true,
    type: 'escaped',
    fix: [fix],
    expected: { file: 'count.txt', line: 2, label: 'Important', class: 'off by one' },
    summary: 'private summary',
  };
  return { cwd, lesson };
}

test('blind replay separates keys and scores only confirmed findings in the right changed lines', (t) => {
  const { cwd, lesson } = example(t);
  const [brief] = prepare([lesson], cwd);
  assert.doesNotMatch(JSON.stringify(brief), /private|escaped|off by one|count.txt|Important/);
  const finding = { label: 'Important', file: 'count.txt', line: 2, matched: true };
  const check = (patch) =>
    score([lesson], [{ key: brief.key, findings: [{ ...finding, ...patch }] }], cwd).caught;
  assert.equal(check({}), 1);
  for (const patch of [{ line: 1 }, { file: 'other' }, { label: 'Nit' }, { matched: false }])
    assert.equal(check(patch), 0);
  assert.throws(() => score([lesson], [], cwd), /missing/);
  assert.throws(() => prepare([{ ...lesson, confirmed: false }], cwd), /confirmed/);
  assert.throws(() => prepare([{ ...lesson, expected: { ...lesson.expected, line: 1 } }], cwd), /hunk/);
  assert.throws(() => prepare([lesson, { ...lesson, id: 'repeated', type: 'repeated' }], cwd), /duplicate/);
  assert.throws(() => prepare([{ ...lesson, base: 'HEAD' }], cwd), /commit/);
  assert.equal(prepare([{ ...lesson, type: 'repeated' }], cwd).length, 1);
});
test('clean cases need an observation window and count false alarms', (t) => {
  const { cwd, lesson } = example(t);
  const clean = { ...lesson, type: 'clean', expected: null, fix: [], date: '2020-03-01' };
  const now = Date.now() + 32 * 86400000;
  assert.throws(() => prepare([{ ...clean, date: new Date().toISOString().slice(0, 10) }], cwd), /30 days/);
  const [brief] = prepare([clean], cwd, now);
  const rows = [{ key: brief.key, findings: [{ label: 'Important', file: 'count.txt', line: 2 }] }];
  assert.equal(score([clean], rows, cwd, now).falseAlarms, 1);
  assert.throws(() => score([clean], [{ key: brief.key, findings: [{}] }], cwd, now), /finding/);
  assert.throws(() => score([clean], rows.concat(rows), cwd, now), /duplicate/);
});
