import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { snapshot } from './workspace-proof.mjs';

test('read-only evidence detects edits even when status already says modified or untracked', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'snapshot-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: dir });
  git('init', '-q');
  const write = (file, text) => writeFileSync(path.join(dir, file), text);
  write('tracked', 'v1');
  git('add', 'tracked');
  write('tracked', 'v2');
  write('local', 'note 1');
  const before = snapshot(dir);
  assert.match(before, /^[a-f0-9]{64}$/);
  assert.equal(snapshot(dir), before);
  write('tracked', 'v3');
  assert.notEqual(snapshot(dir), before);
  write('tracked', 'v2');
  write('local', 'note 2');
  assert.notEqual(snapshot(dir), before);
  write('local', 'note 1');
  assert.equal(snapshot(dir), before);
  git('add', 'tracked');
  assert.notEqual(snapshot(dir), before);
});
test(
  'a symlink records only the link target, never outside content',
  { skip: process.platform === 'win32' },
  (t) => {
    const parent = mkdtempSync(path.join(tmpdir(), 'snapshot-'));
    t.after(() => rmSync(parent, { recursive: true, force: true }));
    const dir = mkdtempSync(path.join(parent, 'repo-'));
    execFileSync('git', ['init', '-q'], { cwd: dir });
    const file = path.join(parent, 'outside');
    writeFileSync(file, 'one');
    symlinkSync(file, path.join(dir, 'link'));
    const before = snapshot(dir);
    writeFileSync(file, 'two');
    assert.equal(snapshot(dir), before);
  },
);
