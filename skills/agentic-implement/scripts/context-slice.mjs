#!/usr/bin/env node
// Usage: node context-slice.mjs --root <dir> --range <file>:<first>:<last>
//        [--range ...] [--max-bytes 6000]
// Read-only, UTF-8 source excerpts in caller priority order. The byte cap includes JSON
// escaping and the final newline. Exit 0: complete; 1: partial; 2: invalid/unreadable input
// or metadata that cannot fit. Import contextSlice(argv) for { exitCode, output }.
import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, openSync, readSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_MAX_BYTES = 6000;
const MAX_FILE_BYTES = 16 * 1024 * 1024;
class SliceError extends Error {
  constructor(code, message, rangeIndex) {
    super(message);
    this.code = code;
    this.rangeIndex = rangeIndex;
  }
}
const fail = (code, message, rangeIndex) => { throw new SliceError(code, message, rangeIndex); };
const serialize = value => JSON.stringify(value) + '\n';

function positiveInteger(value) {
  return typeof value === 'string' && /^[1-9][0-9]*$/.test(value) && Number.isSafeInteger(Number(value));
}
function relativePath(value, rangeIndex) {
  const normalized = path.posix.normalize(value);
  if (!value || /[\\:\u0000-\u001f\u007f]/.test(value) || path.posix.isAbsolute(value)
    || path.win32.isAbsolute(value) || normalized === '.' || normalized === '..' || normalized.startsWith('../'))
    fail('PATH', 'Source paths must be relative, use forward slashes and remain inside --root.', rangeIndex);
  return normalized;
}
function parseArgs(args) {
  if (!Array.isArray(args) || args.some(arg => typeof arg !== 'string'))
    fail('ARGUMENTS', 'Arguments must be an array of strings.');
  let root, maxBytes = DEFAULT_MAX_BYTES, seenMax = false;
  const ranges = [];
  for (let i = 0; i < args.length; i += 2) {
    const flag = args[i], value = args[i + 1];
    if (!['--root', '--range', '--max-bytes'].includes(flag) || value === undefined)
      fail('ARGUMENTS', 'Use --root <dir> --range <relative-file>:<first>:<last> [--range ...] [--max-bytes 6000].');
    if (flag === '--root') {
      if (root !== undefined || !value) fail('ARGUMENTS', 'Provide --root exactly once.');
      root = value;
    } else if (flag === '--max-bytes') {
      if (seenMax || !positiveInteger(value) || Number(value) < 2048 || Number(value) > 65536)
        fail('ARGUMENTS', '--max-bytes must be one integer from 2048 to 65536.');
      seenMax = true;
      maxBytes = Number(value);
    } else {
      const match = /^(.*):([^:]+):([^:]+)$/.exec(value);
      if (!match || !positiveInteger(match[2]) || !positiveInteger(match[3]) || Number(match[2]) > Number(match[3]))
        fail('RANGE', 'Each range needs a relative path and positive first:last integers with first <= last.', ranges.length);
      ranges.push({ path: relativePath(match[1], ranges.length), first: Number(match[2]), last: Number(match[3]) });
    }
  }
  if (root === undefined || ranges.length === 0 || ranges.length > 16)
    fail('ARGUMENTS', 'Provide one --root and between 1 and 16 --range arguments.');
  return { root, maxBytes, ranges };
}

function resolveRoot(root) {
  try {
    const resolved = realpathSync(root);
    if (!statSync(resolved).isDirectory()) throw new Error();
    return resolved;
  } catch { fail('ROOT', '--root must name a readable existing directory.'); }
}
function sameSource(before, after) {
  return ['dev', 'ino', 'mode', 'size', 'mtimeNs', 'ctimeNs'].every(key => before[key] === after[key]);
}
function readSource(root, relative, rangeIndex) {
  let fd;
  const tooLarge = () => fail('FILE_TOO_LARGE', 'Source exceeds 16 MiB; use existing streaming tools for larger inputs.', rangeIndex);
  const changed = () => fail('SOURCE_CHANGED', 'Source changed while being read; retry against a stable checkout.', rangeIndex);
  try {
    const source = realpathSync(path.resolve(root, relative));
    const fromRoot = path.relative(root, source);
    if (fromRoot === '..' || fromRoot.startsWith(`..${path.sep}`) || path.isAbsolute(fromRoot))
      fail('PATH', 'The source resolves outside --root, including through a symlink.', rangeIndex);
    const before = statSync(source, { bigint: true });
    if (!before.isFile()) fail('FILE_TYPE', 'Each source must be a regular file.', rangeIndex);
    fd = openSync(source, constants.O_RDONLY | (constants.O_NONBLOCK ?? 0) | (constants.O_NOFOLLOW ?? 0));
    const info = fstatSync(fd, { bigint: true });
    if (!info.isFile()) fail('FILE_TYPE', 'Each source must be a regular file.', rangeIndex);
    // O_NOFOLLOW covers only the final component. Bind the opened descriptor to the
    // checked file identity so an ancestor swap cannot substitute another source.
    if (!sameSource(before, info)) changed();
    if (info.size > BigInt(MAX_FILE_BYTES)) tooLarge();
    const chunks = [];
    let total = 0;
    // Bound the actual read too, in case the file grows after stat or reports size zero.
    for (;;) {
      const chunk = Buffer.allocUnsafe(Math.min(64 * 1024, MAX_FILE_BYTES + 1 - total));
      const count = readSync(fd, chunk, 0, chunk.length, null);
      if (count === 0) break;
      total += count;
      if (total > MAX_FILE_BYTES) tooLarge();
      chunks.push(chunk.subarray(0, count));
    }
    // Keep bytes private until both the descriptor and its cited pathname still match
    // the checked snapshot. Ignore atime, which our own read may legitimately update.
    if (!sameSource(info, fstatSync(fd, { bigint: true })) || info.size !== BigInt(total)
      || realpathSync(path.resolve(root, relative)) !== source
      || !sameSource(info, statSync(source, { bigint: true }))) changed();
    return Buffer.concat(chunks, total);
  } catch (error) {
    if (error instanceof SliceError) throw error;
    fail('READ', 'Cannot read the requested source file.', rangeIndex);
  } finally { if (fd !== undefined) closeSync(fd); }
}

function readRange(root, range, rangeIndex, maxBytes) {
  const bytes = readSource(root, range.path, rangeIndex);
  let text;
  try { text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes); }
  catch { fail('ENCODING', 'Source must be valid UTF-8.', rangeIndex); }
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(text))
    fail('BINARY', 'Source contains binary control characters; use a text source.', rangeIndex);
  const lines = [];
  let fileLines = 0, prefixBytes = 0, accepting = true;
  // Count all lines without building a potentially huge line array. Keep only a prefix
  // that could fit the output; a line too large for the packet cannot be split or skipped.
  for (let start = 0; start < text.length;) {
    const newline = text.indexOf('\n', start);
    const end = newline < 0 ? text.length : newline + 1;
    fileLines++;
    if (fileLines >= range.first && fileLines <= range.last && accepting) {
      const line = text.slice(start, end);
      prefixBytes += Buffer.byteLength(line);
      if (prefixBytes > maxBytes) accepting = false;
      else lines.push(line);
    }
    start = end;
  }
  if (range.first > fileLines) fail('RANGE', 'The requested first line is beyond the end of the file.', rangeIndex);
  const last = Math.min(range.last, fileLines);
  return { lines, entry: {
    path: range.path, sha256: createHash('sha256').update(bytes).digest('hex'),
    fileBytes: bytes.length, fileLines,
    requested: { first: range.first, last: range.last }, effective: { first: range.first, last },
    returned: null, omittedLines: last - range.first + 1,
  } };
}

function allocate(sources, maxBytes) {
  const packet = { schemaVersion: 1, status: 'partial', maxBytes, ranges: sources.map(source => source.entry) };
  if (Buffer.byteLength(serialize(packet)) > maxBytes)
    fail('METADATA_BUDGET', 'All requested range metadata must fit. Increase --max-bytes or request fewer ranges.');
  for (const { entry, lines } of sources) {
    const setPrefix = count => {
      entry.returned = count === 0 ? null : {
        first: entry.effective.first, last: entry.effective.first + count - 1,
        text: lines.slice(0, count).join(''),
      };
      entry.omittedLines = entry.effective.last - entry.effective.first + 1 - count;
      packet.status = packet.ranges.every(range => range.omittedLines === 0) ? 'complete' : 'partial';
    };
    // Serialized size includes UTF-8, JSON escapes, numeric bounds, status and the newline.
    // Binary search avoids repeatedly serializing the packet once for every tiny line.
    let first = 0, last = lines.length;
    while (first < last) {
      const count = Math.ceil((first + last) / 2);
      setPrefix(count);
      if (Buffer.byteLength(serialize(packet)) <= maxBytes) first = count;
      else last = count - 1;
    }
    setPrefix(first);
  }
  return { exitCode: packet.status === 'complete' ? 0 : 1, output: serialize(packet) };
}

export function contextSlice(args) {
  let maxBytes = DEFAULT_MAX_BYTES;
  try {
    const options = parseArgs(args);
    maxBytes = options.maxBytes;
    const root = resolveRoot(options.root);
    const sources = options.ranges.map((range, i) => readRange(root, range, i, maxBytes));
    return allocate(sources, maxBytes);
  } catch (error) {
    const detail = error instanceof SliceError
      ? { code: error.code, message: error.message, ...(error.rangeIndex === undefined ? {} : { rangeIndex: error.rangeIndex }) }
      : { code: 'READ', message: 'Cannot read the requested source.' };
    return { exitCode: 2, output: serialize({ schemaVersion: 1, status: 'error', maxBytes, error: detail }) };
  }
}
const real = p => { try { return realpathSync(p); } catch { return path.resolve(p); } };
if (process.argv[1] && real(process.argv[1]) === real(fileURLToPath(import.meta.url))) {
  const result = contextSlice(process.argv.slice(2));
  process.stdout.write(result.output);
  process.exitCode = result.exitCode;
}
