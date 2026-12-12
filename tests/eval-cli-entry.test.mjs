import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const METRICS = path.join(ROOT, 'evals', 'metrics.mjs');

test('metrics CLI runs through a symlinked parent directory', (t) => {
  const temp = mkdtempSync(path.join(os.tmpdir(), 'eval-metrics-entry-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const aliasParent = path.join(temp, 'evals-alias');
  symlinkSync(path.dirname(METRICS), aliasParent, 'dir');

  const run = spawnSync(process.execPath, [path.join(aliasParent, 'metrics.mjs')], { encoding: 'utf8' });
  assert.equal(run.status, 2, run.stdout + run.stderr);
  assert.match(run.stderr, /metrics: Usage:/);
});

test('metrics module import does not execute for an opaque argv entry', () => {
  const sourceUrl = pathToFileURL(METRICS).href;
  const code = `process.argv[1] = 'opaque entry token'; await import(${JSON.stringify(sourceUrl)});`;
  const run = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.equal(run.stdout, '');
  assert.equal(run.stderr, '');
});
