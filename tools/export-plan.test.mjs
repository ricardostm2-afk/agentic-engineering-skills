import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { attachReceipt, planExport, assertPlanAccepted, RECEIPT } from './export-plan.mjs';

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'export-plan-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const tree = attachReceipt(new Map([['README.md', { dados: Buffer.from('original\n'), modo: 0o644 }]]));
  const write = () => { for (const [name, e] of tree) writeFileSync(path.join(root, name), e.dados, { mode: e.modo }); };
  return { root, tree, write };
}

test('empty destination and exact regeneration need no acceptance', (t) => {
  const { root, tree, write } = fixture(t);
  const empty = planExport(tree, root);
  assert.equal(empty.requiresAcceptance, false); assert.equal(empty.created.length, 2);
  write(); const same = planExport(tree, root);
  assert.equal(same.unchanged.length, 2); assert.equal(same.updated.length, 0);
  assertPlanAccepted(same);
});
test('edits and unknown files survive planning and require the exact reviewed digest', (t) => {
  const { root, tree, write } = fixture(t); write();
  writeFileSync(path.join(root, 'README.md'), 'independent improvement\n');
  writeFileSync(path.join(root, 'new-check.mjs'), 'keep me\n');
  const plan = planExport(tree, root);
  assert.deepEqual(plan.conflicts.map((c) => c.reason), ['changed-since-export', 'not-generated']);
  assert.throws(() => assertPlanAccepted(plan), /independent changes/);
  assertPlanAccepted(plan, plan.digest);
  writeFileSync(path.join(root, 'new-check.mjs'), 'another improvement\n');
  assert.throws(() => assertPlanAccepted(planExport(tree, root), plan.digest), /plan changed/);
  assert.equal(readFileSync(path.join(root, 'README.md'), 'utf8'), 'independent improvement\n');
});
test('legacy destination differences and downgrades are visible', (t) => {
  const { root, tree } = fixture(t);
  mkdirSync(path.join(root, '.claude-plugin'));
  writeFileSync(path.join(root, '.claude-plugin/plugin.json'), '{"version":"2.3.0"}');
  tree.set('.claude-plugin/plugin.json', { dados: Buffer.from('{"version":"2.1.0"}'), modo: 0o644 });
  attachReceipt(tree);
  const plan = planExport(tree, root);
  assert.ok(plan.conflicts.some((c) => c.reason === 'version-regression'));
  assert.throws(() => assertPlanAccepted(plan), /independent changes/);
});
test('deleted managed files and invalid receipts fail safely', (t) => {
  const { root, tree, write } = fixture(t); write(); rmSync(path.join(root, 'README.md'));
  assert.equal(planExport(tree, root).conflicts[0].reason, 'changed-since-export');
  writeFileSync(path.join(root, RECEIPT), '{bad');
  assert.throws(() => planExport(tree, root), /invalid export receipt/);
});
test('receipt is deterministic and carries no local paths or timestamps', (t) => {
  const { tree } = fixture(t); const first = tree.get(RECEIPT).dados;
  attachReceipt(tree); assert.deepEqual(tree.get(RECEIPT).dados, first);
  const receipt = JSON.parse(first); assert.deepEqual(Object.keys(receipt), ['schemaVersion', 'files']);
  assert.match(receipt.files['README.md'].sha256, /^[a-f0-9]{64}$/);
});
test('destination links cannot redirect a generated write', { skip: process.platform === 'win32' }, (t) => {
  const { root, tree } = fixture(t);
  const external = mkdtempSync(path.join(tmpdir(), 'export-external-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  writeFileSync(path.join(external, 'keep'), 'keep');
  symlinkSync(path.join(external, 'keep'), path.join(root, 'README.md'));
  assert.throws(() => planExport(tree, root), /unsupported destination entry/);
  assert.equal(readFileSync(path.join(external, 'keep'), 'utf8'), 'keep');
});

test('installed receipt rejects tampering, missing entries and extra files', async (t) => {
  const { verifyReceipt } = await import('./export-plan.mjs');
  const { root, write } = fixture(t);
  assert.throws(() => verifyReceipt(root), /missing/);
  write();
  assert.equal(verifyReceipt(root), 1);
  writeFileSync(path.join(root, 'README.md'), 'changed');
  assert.throws(() => verifyReceipt(root), /README.md/);
  rmSync(path.join(root, 'README.md'));
  assert.throws(() => verifyReceipt(root), /README.md/);
  write();
  writeFileSync(path.join(root, 'extra'), 'local');
  assert.throws(() => verifyReceipt(root), /extra/);
});

test('the receipt CLI must really check content through a linked parent', {skip: process.platform==='win32'}, async t=>{
  const {spawnSync}=await import('node:child_process');
  const {cpSync}=await import('node:fs');
  const {root}=fixture(t);
  const pkg=path.join(root,'demo');
  mkdirSync(path.join(pkg,'tools'),{recursive:true});
  cpSync(new URL('./export-plan.mjs',import.meta.url),path.join(pkg,'tools/export-plan.mjs'));
  symlinkSync(pkg,path.join(root,'alias'),'dir');
  const check=spawnSync(process.execPath,[path.join(root,'alias/tools/export-plan.mjs'),'--check'],{encoding:'utf8'});
  assert.equal(check.status,1);
  assert.match(check.stderr,/missing/);
});
