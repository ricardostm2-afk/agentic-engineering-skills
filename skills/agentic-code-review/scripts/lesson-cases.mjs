// Confirmed JSONL lessons -> blind replay jobs. No checkout, model or network.
// The person comparing a finding to the private answer key sets matched:true.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ensure = (ok, reason) => {
  if (!ok) throw new Error(reason);
};
const text = (s) => typeof s === 'string' && s.trim().length > 0;
const location = (e) =>
  text(e?.file) &&
  !/^(?:\/|[a-z]:)|\\|(^|\/)\.\.?(\/|$)|[\0\r\n]/i.test(e.file) &&
  Number.isSafeInteger(e.line) &&
  e.line > 0;
const day = 86400000;

function compile(lessons, cwd, now) {
  function git(...args) {
    return execFileSync('git', ['--no-replace-objects', '--literal-pathspecs', ...args], {
      cwd,
      encoding: 'utf8',
      env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    }).trim();
  }
  function commit(value) {
    ensure(typeof value === 'string' && /^[a-f0-9]{7,64}$/.test(value), 'expected commit hash');
    return git('rev-parse', '--verify', value + '^{commit}');
  }
  ensure(lessons.length, 'empty set');
  const ids = new Set(),
    tips = new Set();
  return lessons.map((row) => {
    ensure(row?.confirmed === true, 'every case must be confirmed');
    ensure(text(row.id) && !ids.has(row.id), 'missing or duplicate lesson ID');
    ids.add(row.id);
    const date = Date.parse(row.date);
    ensure(
      Number.isFinite(date) && new Date(date).toISOString().slice(0, 10) === row.date && date <= now,
      'invalid date',
    );
    const base = commit(row.base),
      sha = commit(row.sha);
    ensure(!tips.has(sha), 'duplicate change (keep tuning and held-out data disjoint)');
    tips.add(sha);
    ensure(base !== sha && git('merge-base', base, sha) === base, 'base must precede change');
    const key = createHash('sha256')
      .update(base + '..' + sha)
      .digest('hex');
    const brief = { key, base, sha };
    ensure(Array.isArray(row.fix), 'expected fix list');
    if (row.type === 'clean') {
      const integrated = Math.max(date, Number(git('show', '-s', '--format=%ct', sha)) * 1000);
      ensure(integrated <= now - 30 * day, 'clean cases require 30 days');
      ensure(row.expected === null && !row.fix.length, 'invalid clean case');
      return { brief };
    }
    const e = row.expected;
    ensure(
      ['escaped', 'repeated'].includes(row.type) && location(e) && e.label === 'Important' && text(e.class),
      'invalid lesson',
    );
    ensure(row.fix.length, 'missing fix');
    for (const value of row.fix) {
      const fix = commit(value);
      ensure(fix !== sha && git('merge-base', sha, fix) === sha, 'fix must follow defect');
    }
    const diff = git('diff', '--no-ext-diff', '--no-textconv', '--unified=0', base, sha, '--', e.file);
    const spans = [...diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)].map(([, line, n = '1']) => [
      Number(line),
      Number(line) + Number(n),
    ]);
    const hunk = spans.find(([a, b]) => a <= e.line && e.line < b);
    ensure(hunk, 'expected location must be inside a changed hunk on the new side');
    return { brief, file: e.file, hunk };
  });
}
export function prepare(lessons, cwd, now = Date.now()) {
  return compile(lessons, cwd, now).map((x) => x.brief);
}
export function score(lessons, results, cwd, now = Date.now()) {
  const cases = compile(lessons, cwd, now),
    observed = new Map();
  for (const row of results) {
    ensure(text(row?.key) && !observed.has(row.key), 'invalid or duplicate result');
    ensure(
      Array.isArray(row.findings) &&
        row.findings.every((f) => location(f) && ['Important', 'Nit'].includes(f.label)),
      'invalid finding',
    );
    observed.set(
      row.key,
      row.findings.filter((f) => f.label === 'Important'),
    );
  }
  const missed = [],
    alarms = [];
  let defects = 0;
  for (const {
    brief: { key },
    file,
    hunk,
  } of cases) {
    ensure(observed.has(key), 'missing result');
    const important = observed.get(key);
    if (!hunk) {
      if (important.length) alarms.push(key);
      continue;
    }
    defects++;
    if (
      !important.some((f) => f.matched === true && f.file === file && hunk[0] <= f.line && f.line < hunk[1])
    )
      missed.push(key);
  }
  ensure(observed.size === cases.length, 'unexpected results');
  return {
    defects,
    caught: defects - missed.length,
    missed,
    clean: cases.length - defects,
    falseAlarms: alarms.length,
    alarms,
  };
}
const lines = (file) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));
if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const [mode, file, findings, ...rest] = process.argv.slice(2);
    ensure(
      !rest.length && file && ((mode === 'prepare' && !findings) || (mode === 'score' && findings)),
      'Usage: node lesson-cases.mjs prepare lessons.jsonl | score lessons.jsonl findings.jsonl',
    );
    const cwd = process.cwd();
    if (mode === 'prepare') for (const row of prepare(lines(file), cwd)) console.log(JSON.stringify(row));
    else console.log(JSON.stringify(score(lines(file), lines(findings), cwd)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
