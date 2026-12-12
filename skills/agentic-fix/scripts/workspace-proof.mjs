// Print one digest only. No raw file contents, inventories or patches leave the process.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, readlinkSync, realpathSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export function snapshot(cwd) {
  function git(...args) {
    return execFileSync('git', ['--no-optional-locks', ...args], {
      cwd,
      encoding: 'utf8',
      maxBuffer: 32 * 1024 * 1024,
      env: { ...process.env, GIT_NO_LAZY_FETCH: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  }
  if (git('rev-parse', '--show-prefix').trim()) throw new Error('run at repository root');
  const digest = createHash('sha256');
  const append = (v) => digest.update(JSON.stringify(v) + '\n');
  append(
    git('status', '--porcelain=v2', '--branch', '--untracked-files=no', '--ignore-submodules=all', '-z'),
  );
  append(git('ls-files', '--stage', '-z'));
  const names = git('ls-files', '--cached', '--others', '--exclude-standard', '-z')
    .split('\0')
    .filter(Boolean);
  for (const name of names.sort()) {
    if (name.includes('\ufffd')) throw new Error('unsupported path encoding');
    const file = path.join(cwd, name);
    let st;
    try {
      // A tracked subtree could have been replaced with a link after checkout.
      const parents = name.split('/').slice(0, -1);
      let current = cwd;
      for (const part of parents) {
        current = path.join(current, part);
        if (!lstatSync(current).isDirectory()) throw new Error('unsupported parent');
      }
      st = lstatSync(file);
    } catch (e) {
      if (e.code !== 'ENOENT') throw e;
      append([name, 'deleted']);
      continue;
    }
    if (!st.isFile() && !st.isSymbolicLink()) throw new Error('unsupported file or submodule');
    const bytes = st.isSymbolicLink() ? readlinkSync(file, { encoding: 'buffer' }) : readFileSync(file);
    append([name, st.mode, createHash('sha256').update(bytes).digest('hex')]);
  }
  return digest.digest('hex');
}
if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    const [before, ...extra] = process.argv.slice(2);
    if (extra.length || (before !== undefined && !/^[a-f0-9]{64}$/.test(before)))
      throw new Error('invalid digest');
    const now = snapshot(process.cwd());
    if (before === undefined) console.log(now);
    else if (before === now) console.log('Unchanged Git workspace');
    else {
      console.error('Workspace changed');
      process.exitCode = 1;
    }
  } catch {
    console.error('No workspace proof. Check the root, inputs and Git support.');
    process.exitCode = 2;
  }
}
