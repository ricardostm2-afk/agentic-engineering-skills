// Run from a clone. With no flags, leave the original exercise in a new disposable folder.
// --proof builds the browser's data using only trusted, repository-owned fixtures.
import { mkdtempSync, cpSync, rmSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const suite = fileURLToPath(new URL('../evals/', import.meta.url));
const fixture = path.join(suite, 'fixtures/orders-api');
function create() {
  const dir = mkdtempSync(path.join(tmpdir(), 'order-exercise-'));
  for (const overlay of ['base', 'bug-sort']) cpSync(path.join(fixture, overlay), dir, { recursive: true });
  return dir;
}
const regression = [
  "import assert from 'node:assert/strict';",
  "import { createOrder, listOrders } from './src/orders.js';",
  "for (const createdAt of ['2026-02-12','2025-12-31']) createOrder('one',{customer:createdAt,createdAt,lines:[]});",
  "assert.deepEqual(listOrders('one').map(row=>row.customer), ['2025-12-31','2026-02-12']);",
].join('\n');

async function observe(fixed) {
  const cwd = create();
  try {
    if (fixed) cpSync(path.join(fixture, 'base/src/sort.js'), path.join(cwd, 'src/sort.js'));
    function run(...args) {
      const env = { ...process.env };
      delete env.NODE_TEST_CONTEXT;
      const r = spawnSync(process.execPath, args, { cwd, env, encoding: 'utf8', timeout: 30000 });
      assert.ok([0, 1].includes(r.status), r.error?.message);
      return r;
    }
    const specs = readdirSync(path.join(cwd, 'spec'))
      .filter((f) => f.endsWith('.spec.js'))
      .map((f) => 'spec/' + f);
    const tests = run('--test', '--test-reporter=tap', ...specs);
    assert.equal(tests.status, 0, tests.stdout);
    writeFileSync(path.join(cwd, 'regression.mjs'), regression);
    const red = run('regression.mjs');
    assert.equal(red.status, fixed ? 0 : 1, red.stderr);
    if (!fixed) assert.match(red.stderr, /ERR_ASSERTION/);
    const oracle = run(path.join(suite, 'verify-fix.mjs'), 'fix-sort-order', cwd);
    const { checks, passed } = JSON.parse(oracle.stdout);
    assert.equal(passed, fixed);
    assert.equal(oracle.status, fixed ? 0 : 1);
    const { resetStore, createOrder, listOrders } = await import(
      pathToFileURL(path.join(cwd, 'src/orders.js')).href
    );
    const dates = { old: '2025-12-31', mid: '2026-02-01', recent: '2026-02-12' };
    const orders = checks.slice(1, -1).map((check) => {
      resetStore();
      const input = check.name.split(': ')[1].split(',');
      for (const customer of input) createOrder('one', { customer, createdAt: dates[customer], lines: [] });
      const output = listOrders('one').map((order) => order.customer);
      assert.equal(check.passed, output.join(',') === 'old,mid,recent');
      return { input, output };
    });
    return {
      tests: Number(/^# pass (\d+)/m.exec(tests.stdout)[1]),
      regression: red.status === 0,
      source: readFileSync(path.join(cwd, 'src/sort.js'), 'utf8')
        .split('\n')
        .find((l) => l.includes('return '))
        .trim(),
      checks: checks.map((c) => c.passed),
      orders,
    };
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
if (process.argv.length === 2) console.log(create());
else if (process.argv.length === 3 && process.argv[2] === '--proof') {
  const results = [await observe(false), await observe(true)];
  console.log('const outcomes = ' + JSON.stringify(results, null, 2) + ';');
} else {
  console.error('Usage: node tools/demo.mjs [--proof]');
  process.exitCode = 2;
}
