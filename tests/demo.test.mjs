import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, rmSync, readFileSync } from 'node:fs';
import path from 'node:path';

test('disposable exercise starts with the actual buggy source, never the answer', (t) => {
  const folder = execFileSync(process.execPath, ['tools/demo.mjs'], { encoding: 'utf8' }).trim();
  assert.ok(path.basename(folder).startsWith('order-exercise-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  assert.match(readFileSync(path.join(folder, 'src/sort.js'), 'utf8'), / > /);
  assert.ok(existsSync(path.join(folder, 'spec/orders.spec.js')));
  assert.equal(spawnSync(process.execPath, ['tools/demo.mjs', folder]).status, 2);
});
test('offline page stays tied to both real fixture executions and the independent checker', () => {
  const data = execFileSync(process.execPath, ['tools/demo.mjs', '--proof'], { encoding: 'utf8' });
  assert.equal(data, readFileSync('demo/outcomes.js', 'utf8'));
  const [before, after] = JSON.parse(data.slice(data.indexOf('['), -2));
  for (const stage of [before, after]) {
    assert.equal(stage.tests, 7);
    assert.equal(stage.orders.length, 6);
    assert.equal(stage.checks.length, 8);
  }
  assert.equal(before.checks.filter(Boolean).length, 2);
  assert.equal(after.checks.filter(Boolean).length, 8);
  assert.equal(before.regression, false);
  assert.equal(after.regression, true);
  assert.equal(readFileSync('demo/index.html', 'utf8').includes('src="outcomes.js"'), true);
});
