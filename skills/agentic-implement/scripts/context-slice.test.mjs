import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs, { chmodSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./context-slice.mjs', import.meta.url));
function fixture(t, files) {
  const root = mkdtempSync(path.join(tmpdir(), 'context-slice-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) writeFileSync(path.join(root, name), content);
  return root;
}
function run(root, args = [], options = {}) {
  return runArgs(['--root', root, ...args], options);
}
function runArgs(args, options = {}, script = SCRIPT) {
  const result = spawnSync(process.execPath, [script, ...args], {
    encoding: 'utf8', timeout: 10000, maxBuffer: 128 * 1024, ...options,
  });
  assert.ifError(result.error);
  assert.equal(result.stderr, '', result.stderr);
  assert.ok(result.stdout.endsWith('\n'), 'the CLI must emit newline-terminated JSON');
  return { ...result, json: JSON.parse(result.stdout) };
}
function assertError(result, code) {
  assert.equal(result.status, 2, result.stdout.slice(0, 300));
  assert.equal(result.json.status, 'error');
  if (code) assert.equal(result.json.error.code, code);
  assert.ok(Buffer.byteLength(result.stdout) <= 2048, 'even errors fit the minimum byte ceiling');
}
function withFsHook(name, hook, action) {
  const original = fs[name];
  fs[name] = (...args) => hook(original, ...args);
  syncBuiltinESMExports();
  try { return action(); }
  finally { fs[name] = original; syncBuiltinESMExports(); }
}

test('CLI returns exact source lines, a full-file fingerprint and transparent EOF clamping', (t) => {
  const root = fixture(t, { 'source.txt': 'abc\n' });
  const result = run(root, ['--range', './source.txt:1:9']);
  assert.equal(result.status, 0, result.stdout);
  assert.ok(Buffer.byteLength(result.stdout) <= 6000);
  assert.deepEqual(result.json, {
    schemaVersion: 1, status: 'complete', maxBytes: 6000,
    ranges: [{
      path: 'source.txt',
      sha256: 'edeaaff3f1774ad2888673770c6d64097e391bc362d7d6fb34982ddf0efd18cb',
      fileBytes: 4, fileLines: 1,
      requested: { first: 1, last: 9 }, effective: { first: 1, last: 1 },
      returned: { first: 1, last: 1, text: 'abc\n' }, omittedLines: 0,
    }],
  });
});

test('byte budget counts UTF-8, JSON escaping and the newline while retaining every range', (t) => {
  const line = '🦊"\\\t'.repeat(100) + '\n';
  const root = fixture(t, {
    'a.txt': line.repeat(3), 'b.txt': 'last\n', 'c.txt': 'x'.repeat(3000) + '\nnext\n',
  });
  const args = ['--range', 'a.txt:1:3', '--range', 'b.txt:1:1', '--range', 'c.txt:1:2', '--max-bytes', '2048'];
  const result = run(root, args);
  assert.equal(result.status, 1, result.stdout);
  assert.equal(result.json.status, 'partial');
  assert.ok(Buffer.byteLength(result.stdout) <= 2048);
  assert.deepEqual(result.json.ranges.map(r => r.path), ['a.txt', 'b.txt', 'c.txt']);
  assert.deepEqual(result.json.ranges.map(r => [r.returned, r.omittedLines]), [
    [{ first: 1, last: 1, text: line }, 2],
    [{ first: 1, last: 1, text: 'last\n' }, 0],
    [null, 2],
  ]);
  assert.equal(result.stdout, run(root, args).stdout, 'unchanged input must produce identical JSON bytes');
});

test('a too-long first line stays wholly omitted and does not consume the next range budget', (t) => {
  const root = fixture(t, { 'long.txt': '\u00e9'.repeat(3000) + '\nsecond\n', 'small.txt': 'ok' });
  const result = run(root, ['--range', 'long.txt:1:2', '--range', 'small.txt:1:1', '--max-bytes', '2048']);
  assert.equal(result.status, 1, result.stdout);
  assert.ok(Buffer.byteLength(result.stdout) <= 2048);
  assert.equal(result.json.ranges[0].returned, null);
  assert.equal(result.json.ranges[0].omittedLines, 2);
  assert.deepEqual(result.json.ranges[1].returned, { first: 1, last: 1, text: 'ok' });
  assert.equal(result.json.ranges[1].omittedLines, 0);
});

test('a complete packet fits at the exact byte ceiling and one fewer byte omits its whole line', (t) => {
  const root = fixture(t, { 'source.txt': 'x'.repeat(2000) });
  const complete = run(root, ['--range', 'source.txt:1:1']);
  const exactBytes = Buffer.byteLength(complete.stdout);
  assert.ok(exactBytes > 2048 && exactBytes < 6000, 'both budgets retain the same four-digit JSON width');
  const exact = run(root, ['--range', 'source.txt:1:1', '--max-bytes', String(exactBytes)]);
  assert.equal(exact.status, 0, exact.stdout.slice(0, 300));
  assert.equal(Buffer.byteLength(exact.stdout), exactBytes);
  assert.equal(exact.json.ranges[0].returned.text, 'x'.repeat(2000));
  const short = run(root, ['--range', 'source.txt:1:1', '--max-bytes', String(exactBytes - 1)]);
  assert.equal(short.status, 1, short.stdout);
  assert.equal(short.json.ranges[0].returned, null);
  assert.equal(short.json.ranges[0].omittedLines, 1);
  assert.ok(Buffer.byteLength(short.stdout) <= exactBytes - 1);
});

test('metadata that cannot fit is a bounded explicit error, never a packet missing ranges', (t) => {
  const root = fixture(t, { 'source.txt': 'abc\n' });
  const result = run(root, [...Array.from({ length: 16 }, () => ['--range', 'source.txt:1:1']).flat(), '--max-bytes', '2048']);
  assert.equal(result.status, 2, result.stdout);
  assert.equal(result.json.status, 'error');
  assert.equal(result.json.error.code, 'METADATA_BUDGET');
  assert.ok(Buffer.byteLength(result.stdout) <= 2048);
});

test('fingerprints cover omitted source and excerpts preserve CRLF, accents and the final unterminated line', (t) => {
  const root = fixture(t, { 'source.txt': 'first\r\ncaf\u00e9\nlast' });
  const result = run(root, ['--range', 'source.txt:2:20', '--range', 'source.txt:1:1']);
  assert.equal(result.status, 0, result.stdout);
  for (const range of result.json.ranges) {
    assert.equal(range.sha256, 'd2610b885db48895e976e4c268720ca461bac8d082398546fcef351301eef11e');
    assert.equal(range.fileBytes, 17);
    assert.equal(range.fileLines, 3);
  }
  assert.deepEqual(result.json.ranges[0].returned, { first: 2, last: 3, text: 'caf\u00e9\nlast' });
  assert.deepEqual(result.json.ranges[0].effective, { first: 2, last: 3 });
  assert.deepEqual(result.json.ranges[1].returned, { first: 1, last: 1, text: 'first\r\n' });
});

test('strict CLI integers, range limits and argument errors fail explicitly without echoing arbitrary input', (t) => {
  const root = fixture(t, { 'source.txt': 'abc\n' });
  assertError(runArgs([]), 'ARGUMENTS');
  for (const bad of ['0', '-1', '+1', '01', '1.0', '1e0', ' 1', '9007199254740992'])
    assertError(run(root, ['--range', `source.txt:${bad}:2`]), 'RANGE');
  for (const bad of ['0', '2047', '65537', '02048', '2048.0', '2e3', '+2048', ' 2048'])
    assertError(run(root, ['--range', 'source.txt:1:1', '--max-bytes', bad]), 'ARGUMENTS');
  for (const args of [
    [], ['--range'], ['--other', 'value'], ['--range', 'source.txt:1:1', '--root', root],
    ['--range', 'source.txt:1:1', '--max-bytes', '2048', '--max-bytes', '2048'],
    Array.from({ length: 17 }, () => ['--range', 'source.txt:1:1']).flat(),
  ]) assertError(run(root, args), 'ARGUMENTS');
  assertError(run(root, ['--range', 'source.txt:2:1']), 'RANGE');
  const sentinel = 'private-source-name-'.repeat(500);
  const result = run(root, ['--range', `${sentinel}:1:1`, '--max-bytes', '2048']);
  assertError(result);
  assert.ok(!result.stdout.includes('private-source-name'));
});

test('refuses lexical escapes and absolute paths before reading source outside the root', (t) => {
  const parent = fixture(t, { 'outside.txt': 'outside secret\n' });
  const root = path.join(parent, 'root');
  mkdirSync(root);
  for (const name of ['../outside.txt', path.join(parent, 'outside.txt'), '..\\outside.txt', 'C:\\outside.txt', 'C:outside.txt']) {
    const result = run(root, ['--range', `${name}:1:1`]);
    assertError(result, 'PATH');
    assert.ok(!result.stdout.includes('outside secret'));
  }
});

test('allows internal symlinks but rejects file and directory symlinks escaping the root', (t) => {
  const parent = fixture(t, { 'outside.txt': 'outside secret\n' });
  const root = path.join(parent, 'root');
  mkdirSync(root);
  writeFileSync(path.join(root, 'source.txt'), 'abc\n');
  symlinkSync(path.join(root, 'source.txt'), path.join(root, 'inside.txt'), 'file');
  symlinkSync(path.join(parent, 'outside.txt'), path.join(root, 'outside.txt'), 'file');
  symlinkSync(parent, path.join(root, 'outside-dir'), 'dir');
  const inside = run(root, ['--range', 'inside.txt:1:1']);
  assert.equal(inside.status, 0, inside.stdout);
  assert.equal(inside.json.ranges[0].path, 'inside.txt');
  for (const name of ['outside.txt', 'outside-dir/outside.txt'])
    assertError(run(root, ['--range', `${name}:1:1`]), 'PATH');
});

for (const timing of ['after source stat', 'during source read']) {
  test(`refuses an ancestor swap to an outside symlink ${timing}`, async (t) => {
    const parent = fixture(t, {}), root = path.join(parent, 'root');
    const directory = path.join(root, 'source'), outside = path.join(parent, 'outside');
    mkdirSync(directory, { recursive: true });
    mkdirSync(outside);
    writeFileSync(path.join(directory, 'file.txt'), 'inside\n');
    writeFileSync(path.join(outside, 'file.txt'), 'outside secret\n');
    const source = fs.realpathSync(path.join(directory, 'file.txt'));
    const { contextSlice } = await import('./context-slice.mjs');
    let swapped = false;
    const result = withFsHook(timing === 'after source stat' ? 'statSync' : 'readSync', (original, ...args) => {
      const value = original(...args);
      if (!swapped && (timing === 'during source read' ? value > 0 : args[0] === source)) {
        fs.renameSync(directory, path.join(root, 'original-source'));
        symlinkSync(outside, directory, process.platform === 'win32' ? 'junction' : 'dir');
        swapped = true;
      }
      return value;
    }, () => contextSlice(['--root', root, '--range', 'source/file.txt:1:1']));
    assert.equal(swapped, true, 'the real directory must be replaced at the filesystem boundary');
    assertError({ status: result.exitCode, stdout: result.output, json: JSON.parse(result.output) }, 'SOURCE_CHANGED');
    assert.ok(!result.output.includes('outside secret'));
    assert.ok(!result.output.includes('inside\\n'), 'changed sources must not emit even an earlier excerpt');
  });
}

test('refuses an in-place source change during the descriptor read', async (t) => {
  const root = fixture(t, { 'source.txt': 'before\n' });
  const { contextSlice } = await import('./context-slice.mjs');
  let changed = false;
  const result = withFsHook('readSync', (original, ...args) => {
    const count = original(...args);
    if (!changed && count > 0) {
      fs.appendFileSync(path.join(root, 'source.txt'), 'changed\n');
      changed = true;
    }
    return count;
  }, () => contextSlice(['--root', root, '--range', 'source.txt:1:1']));
  assert.equal(changed, true, 'the source must actually change while its descriptor is open');
  assertError({ status: result.exitCode, stdout: result.output, json: JSON.parse(result.output) }, 'SOURCE_CHANGED');
});

test('reports missing, nonregular and unreadable sources rather than omitting errors under a full budget', (t) => {
  const root = fixture(t, { 'source.txt': 'a'.repeat(4000), 'private.txt': 'private\n' });
  mkdirSync(path.join(root, 'directory'));
  assertError(run(root, ['--range', 'missing.txt:1:1']), 'READ');
  assertError(run(root, ['--range', 'directory:1:1']), 'FILE_TYPE');
  assertError(run(path.join(root, 'source.txt'), ['--range', 'source.txt:1:1']), 'ROOT');
  assertError(run(path.join(root, 'missing-root'), ['--range', 'source.txt:1:1']), 'ROOT');
  const laterError = run(root, ['--range', 'source.txt:1:1', '--range', 'missing.txt:1:1', '--max-bytes', '2048']);
  assertError(laterError, 'READ');
  assert.equal(laterError.json.error.rangeIndex, 1);
  chmodSync(root, 0o755);
  chmodSync(path.join(root, 'private.txt'), 0o000);
  // Root can read mode 000; run as an unprivileged uid in that environment to exercise EACCES.
  const permissions = process.platform !== 'win32' && process.getuid?.() === 0 ? { uid: 65534, gid: 65534 } : {};
  assertError(run(root, ['--range', 'private.txt:1:1'], permissions), 'READ');
});

test('rejects binary controls and invalid UTF-8 anywhere in the file, preserving a UTF-8 BOM', (t) => {
  const root = fixture(t, {
    'nul.bin': Buffer.from([0x61, 0x0a, 0x00]),
    'control.bin': Buffer.from([0x61, 0x0a, 0x01]),
    'invalid.txt': Buffer.from([0x61, 0x0a, 0xc3, 0x28]),
    'bom.txt': '\uFEFFabc\n',
  });
  for (const name of ['nul.bin', 'control.bin']) assertError(run(root, ['--range', `${name}:1:1`]), 'BINARY');
  assertError(run(root, ['--range', 'invalid.txt:1:1']), 'ENCODING');
  const bom = run(root, ['--range', 'bom.txt:1:1']);
  assert.equal(bom.status, 0, bom.stdout);
  assert.equal(bom.json.ranges[0].returned.text, '\uFEFFabc\n');
  assert.equal(bom.json.ranges[0].fileBytes, 7);
});

test('refuses files larger than 16 MiB with a streaming-tools instruction', (t) => {
  const root = fixture(t, { 'large.txt': Buffer.alloc(16 * 1024 * 1024 + 1, 0x61) });
  const result = run(root, ['--range', 'large.txt:1:1']);
  assertError(result, 'FILE_TOO_LARGE');
  assert.match(result.json.error.message, /16 MiB.*streaming tools/);
  writeFileSync(path.join(root, 'large.txt'), Buffer.alloc(16 * 1024 * 1024, 0x61));
  const atLimit = run(root, ['--range', 'large.txt:1:1']);
  assert.equal(atLimit.status, 1, atLimit.stdout);
  assert.equal(atLimit.json.ranges[0].fileBytes, 16777216);
  assert.equal(atLimit.json.ranges[0].returned, null);
  assert.equal(atLimit.json.ranges[0].omittedLines, 1);
});

test('a start beyond EOF, including an empty file, is an error', (t) => {
  const root = fixture(t, { 'empty.txt': '', 'source.txt': 'abc\n' });
  assertError(run(root, ['--range', 'empty.txt:1:1']), 'RANGE');
  assertError(run(root, ['--range', 'source.txt:2:2']), 'RANGE');
});

test('the importable API stays silent with an opaque argv entry and matches the CLI', async (t) => {
  const root = fixture(t, { 'source.txt': 'abc\n' });
  const args = ['--root', root, '--range', 'source.txt:1:1'];
  const { contextSlice } = await import('./context-slice.mjs');
  const imported = contextSlice(args), cli = runArgs(args);
  assert.equal(imported.exitCode, cli.status);
  assert.equal(imported.output, cli.stdout);
  const code = `await import(${JSON.stringify(pathToFileURL(SCRIPT).href)});`;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', code, '{"not":"a file"}'], {
    encoding: 'utf8', timeout: 10000,
  });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, '');
  assert.equal(result.stderr, '');
});

test('actual CLI symlinks and parent-directory aliases retain exit 0, 1 and 2 behavior', (t) => {
  const root = fixture(t, { 'source.txt': 'abc\n', 'long.txt': 'x'.repeat(7000) });
  const scriptLink = path.join(root, 'command.mjs'), directoryLink = path.join(root, 'scripts');
  symlinkSync(SCRIPT, scriptLink, 'file');
  symlinkSync(path.dirname(SCRIPT), directoryLink, 'dir');
  for (const script of [scriptLink, path.join(directoryLink, 'context-slice.mjs')]) {
    for (const [range, expected] of [['source.txt:1:1', 0], ['long.txt:1:1', 1], ['missing.txt:1:1', 2]]) {
      const result = runArgs(['--root', root, '--range', range], {}, script);
      assert.equal(result.status, expected, result.stdout);
    }
  }
});
