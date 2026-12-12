// Export planning is read-only. The receipt contains public paths and content hashes only.
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RECEIPT = '.agentic-export.json';
const IGNORED = new Set(['.git', 'node_modules', '__MACOSX']);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const safePath = (p) => typeof p === 'string' && p.length > 0 && !p.includes('\\') &&
  !path.posix.isAbsolute(p) && !/^[A-Za-z]:/.test(p) && path.posix.normalize(p) === p &&
  p.split('/').every((part) => part && part !== '.' && part !== '..' && !IGNORED.has(part));
const validEntry = (entry) => entry && /^[a-f0-9]{64}$/.test(entry.sha256) && [0o644, 0o755].includes(entry.mode);
const same = (a, b) => a?.sha256 === b?.sha256 && (process.platform === 'win32' || a?.mode === b?.mode);
const ordered = (entries) => Object.fromEntries([...entries].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));

export function makeReceipt(tree) {
  const files = [];
  for (const [name, entry] of tree) {
    if (name === RECEIPT) continue;
    if (!safePath(name) || !Buffer.isBuffer(entry.dados) || ![0o644, 0o755].includes(entry.modo)) {
      throw new Error(`invalid export entry: ${name}`);
    }
    files.push([name, { sha256: hash(entry.dados), mode: entry.modo }]);
  }
  return { schemaVersion: 1, files: ordered(files) };
}

export function attachReceipt(tree) {
  tree.set(RECEIPT, { dados: Buffer.from(JSON.stringify(makeReceipt(tree), null, 2) + '\n'), modo: 0o644 });
  return tree;
}

function inventory(directory) {
  const entries = [];
  if (!existsSync(directory)) return {};
  if (!lstatSync(directory).isDirectory() || lstatSync(directory).isSymbolicLink()) throw new Error('export destination must be a real directory');
  const walk = (relative) => {
    for (const item of readdirSync(path.join(directory, relative), { withFileTypes: true })) {
      if (IGNORED.has(item.name)) continue;
      const name = relative ? `${relative}/${item.name}` : item.name;
      if (name === 'evals/results' && item.isDirectory()) continue;
      if (!safePath(name)) throw new Error(`invalid destination path: ${name}`);
      if (item.isSymbolicLink() || (!item.isDirectory() && !item.isFile())) throw new Error(`unsupported destination entry: ${name}`);
      if (item.isDirectory()) walk(name);
      else {
        const absolute = path.join(directory, name);
        entries.push([name, { sha256: hash(readFileSync(absolute)), mode: lstatSync(absolute).mode & 0o111 ? 0o755 : 0o644 }]);
      }
    }
  };
  walk('');
  return ordered(entries);
}

function previousReceipt(directory, current) {
  if (!Object.hasOwn(current, RECEIPT)) return null;
  let receipt;
  try { receipt = JSON.parse(readFileSync(path.join(directory, RECEIPT), 'utf8')); }
  catch { throw new Error('invalid export receipt; preserve and inspect the destination'); }
  if (receipt?.schemaVersion !== 1 || !receipt.files || Array.isArray(receipt.files) || typeof receipt.files !== 'object') {
    throw new Error('unsupported export receipt');
  }
  for (const [name, entry] of Object.entries(receipt.files)) {
    if (!safePath(name) || name === RECEIPT || !validEntry(entry)) throw new Error(`invalid export receipt entry: ${name}`);
  }
  return receipt.files;
}

function version(value) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value ?? '');
  return match ? match.slice(1).map(Number) : null;
}

export function planExport(tree, destination) {
  const generated = makeReceipt(tree).files;
  const expected = { ...generated };
  if (tree.has(RECEIPT)) expected[RECEIPT] = { sha256: hash(tree.get(RECEIPT).dados), mode: 0o644 };
  const current = inventory(destination);
  const previous = previousReceipt(destination, current);
  const result = { schemaVersion: 1, created: [], updated: [], removed: [], unchanged: [], conflicts: [] };
  for (const name of [...new Set([...Object.keys(expected), ...Object.keys(current)])].sort()) {
    const before = Object.hasOwn(current, name) ? current[name] : null;
    const after = Object.hasOwn(expected, name) ? expected[name] : null;
    if (!before) result.created.push(name);
    else if (!after) result.removed.push(name);
    else if (same(before, after)) result.unchanged.push(name);
    else result.updated.push(name);
    if (name === RECEIPT || same(before, after)) continue;
    if (!previous) {
      if (before) result.conflicts.push({ path: name, reason: 'unmanaged-destination' });
    } else if (Object.hasOwn(previous, name)) {
      if (!before || !same(before, previous[name])) result.conflicts.push({ path: name, reason: 'changed-since-export' });
    } else if (before) result.conflicts.push({ path: name, reason: 'not-generated' });
  }
  for (const name of ['.claude-plugin/plugin.json', 'plugin.json']) {
    if (!current[name] || !tree.has(name)) continue;
    try {
      const old = version(JSON.parse(readFileSync(path.join(destination, name), 'utf8')).version);
      const next = version(JSON.parse(tree.get(name).dados.toString('utf8')).version);
      if (old && next) {
        const first = next.findIndex((n, i) => n !== old[i]);
        if (first >= 0 && next[first] < old[first]) result.conflicts.push({ path: name, reason: 'version-regression' });
      }
    } catch { throw new Error(`invalid plugin manifest: ${name}`); }
  }
  result.digest = hash(JSON.stringify({ generated: ordered(Object.entries(expected)), current, previous }));
  result.requiresAcceptance = result.conflicts.length > 0;
  // Internal compare-and-preserve data; do not duplicate the full inventory in CLI plans.
  Object.defineProperty(result, 'snapshot', { value: current });
  return result;
}

export function assertPlanAccepted(plan, acceptedDigest) {
  if (acceptedDigest !== undefined && acceptedDigest !== plan.digest) throw new Error('export plan changed; inspect a fresh plan before applying');
  if (plan.requiresAcceptance && acceptedDigest !== plan.digest) {
    throw new Error(`destination has independent changes; inspect --planear and apply its digest with --aceitar-plano ${plan.digest}`);
  }
}

// A public checkout can check itself offline. The source-side comparison additionally
// detects a coordinated edit to the payload and its receipt.
export function verifyReceipt(directory) {
  const actual = inventory(directory);
  const expected = previousReceipt(directory, actual);
  if (!expected || !Object.keys(expected).length) throw new Error('missing or empty export receipt');
  delete actual[RECEIPT];
  const changed = [...new Set([...Object.keys(expected), ...Object.keys(actual)])]
    .filter((name) => !Object.hasOwn(actual, name) || !Object.hasOwn(expected, name) || !same(actual[name], expected[name]));
  if (changed.length) throw new Error('export differs from receipt: ' + changed.sort().join(', '));
  return Object.keys(expected).length;
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (process.argv.length !== 3 || process.argv[2] !== '--check') throw new Error('Usage: node tools/export-plan.mjs --check');
    console.log('Verified files:', verifyReceipt(path.resolve(import.meta.dirname, '..')));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
