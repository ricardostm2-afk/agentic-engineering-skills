import assert from "node:assert/strict";
import { chmodSync, cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { diagnose, doctorMain } from "../tools/skills-doctor.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const NAME = "agentic-fixture";

function fixture(t, host = "codex") {
  const root = mkdtempSync(path.join(os.tmpdir(), "skills-doctor-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, "home");
  const projectRoot = path.join(root, "project");
  const packageRoot = path.join(root, "package");
  mkdirSync(home);
  mkdirSync(projectRoot);
  const global = path.join(home, host === "codex" ? ".agents/skills" : ".claude/skills");
  const packageSkill = path.join(packageRoot, "skills", NAME);
  mkdirSync(path.join(packageSkill, "references"), { recursive: true });
  mkdirSync(path.join(packageSkill, "scripts"), { recursive: true });
  writeFileSync(path.join(packageSkill, "SKILL.md"), `---\nname: ${NAME}\n---\nfixture\n`);
  writeFileSync(path.join(packageSkill, "references", "guide.md"), "reference bytes\n");
  writeFileSync(path.join(packageSkill, "scripts", "check.mjs"), "export default true;\n");
  const manifest = host === "claude" ? path.join(packageRoot, ".claude-plugin", "plugin.json") : path.join(packageRoot, "plugin.json");
  mkdirSync(path.dirname(manifest), { recursive: true });
  writeFileSync(manifest, JSON.stringify({ name: "fixture", skills: "./skills/", version: "2.0.0" }));
  return {
    root,
    home,
    projectRoot,
    packageRoot,
    packageSkill,
    global,
    options: { host, home, projectRoot, names: [NAME], env: {}, globalRoots: [global] },
  };
}

function installCopy(f, destination = path.join(f.global, NAME)) {
  cpSync(f.packageSkill, destination, { recursive: true });
  return destination;
}

function installPlugin(f, version = "1.0.0") {
  const plugin = path.join(f.root, "installed-plugin");
  cpSync(f.packageSkill, path.join(plugin, "skills", NAME), { recursive: true });
  const manifest = f.options.host === "claude" ? path.join(plugin, ".claude-plugin", "plugin.json") : path.join(plugin, "plugin.json");
  mkdirSync(path.dirname(manifest), { recursive: true });
  writeFileSync(manifest, JSON.stringify({ name: "fixture", skills: "./skills/", version }));
  return plugin;
}

test("content comparison covers nested files and follows a symlinked active install for Codex and Claude", (t) => {
  for (const host of ["codex", "claude"]) {
    const f = fixture(t, host);
    const installedTarget = path.join(f.root, "linked-install", NAME);
    installCopy(f, installedTarget);
    mkdirSync(path.dirname(path.join(f.global, NAME)), { recursive: true });
    symlinkSync(installedTarget, path.join(f.global, NAME), "dir");

    const report = diagnose({ ...f.options, compare: f.packageRoot });
    const comparison = report.comparison.skills[0];
    assert.equal(report.ok, true, host);
    assert.equal(comparison.status, "match", host);
    assert.deepEqual(comparison.files, { missing: [], extra: [], different: [] }, host);
    assert.equal(report.skills[0].selected.symlink, true, host);
    assert.equal(report.skills[0].selected.active, true, host);
  }
});

test("comparison reports missing, extra and different files with an actionable repair", (t) => {
  const f = fixture(t);
  const installed = installCopy(f);
  writeFileSync(path.join(installed, "references", "guide.md"), "changed bytes\n");
  writeFileSync(path.join(installed, "extra.md"), "not shipped\n");
  rmSync(path.join(installed, "scripts", "check.mjs"));

  const comparison = diagnose({ ...f.options, compare: f.packageRoot }).comparison.skills[0];
  assert.equal(comparison.status, "different");
  assert.deepEqual(comparison.files.missing, ["scripts/check.mjs"]);
  assert.deepEqual(comparison.files.extra, ["extra.md"]);
  assert.deepEqual(comparison.files.different, ["references/guide.md"]);
  assert.match(comparison.actionable, /reinstall|relink/i);
  assert.equal(diagnose({ ...f.options, compare: f.packageRoot }).ok, false);
});

test("active selection is distinct from shadowed duplicates and comparison inspects only the active copy", (t) => {
  for (const host of ["codex", "claude"]) {
    const f = fixture(t, host);
    const projectSkill = path.join(f.projectRoot, host === "codex" ? ".agents/skills" : ".claude/skills", NAME);
    installCopy(f, projectSkill);
    const shadowedRoot = path.join(f.root, "shadowed");
    const global = installCopy({ ...f, global: shadowedRoot });
    writeFileSync(path.join(global, "references", "guide.md"), "shadowed difference\n");
    const report = diagnose({ ...f.options, globalRoots: [f.global, shadowedRoot], compare: f.packageRoot });
    const skill = report.skills[0];
    assert.equal(skill.selected.tier, "project", host);
    assert.equal(skill.selected.active, true, host);
    assert.ok(skill.shadowed.some((candidate) => candidate.tier === "global"), host);
    assert.ok(skill.duplicates.some((group) => group.active === true), host);
    assert.ok(skill.duplicates.some((group) => group.active === false), host);
    assert.equal(report.comparison.skills[0].status, "match", host);
  }
});

test("plugin manifest versions are compared when the active candidate is a plugin", (t) => {
  for (const host of ["codex", "claude"]) {
    const f = fixture(t, host);
    const pluginRoot = installPlugin(f, "1.0.0");
    const report = diagnose({ ...f.options, pluginRoot, globalRoots: [], compare: f.packageRoot });
    const version = report.comparison.skills[0].version;
    assert.equal(version.status, "different", host);
    assert.equal(version.expected, "2.0.0", host);
    assert.equal(version.observed, "1.0.0", host);
    assert.equal(report.comparison.skills[0].status, "different", host);
    assert.equal(report.ok, false, host);
  }
});

test("generic CLI keeps discovery read-only and accepts the compare flag", (t) => {
  const f = fixture(t);
  installCopy(f);
  assert.doesNotThrow(() => doctorMain(["--host", "codex", "--home", f.home, "--project", f.projectRoot, "--skill", NAME, "--compare", f.packageRoot]));
  const result = spawnSync(process.execPath, [path.join(ROOT, "tools/skills-doctor.mjs"), "--host", "codex", "--home", f.home, "--project", f.projectRoot, "--skill", NAME, "--compare", f.packageRoot], {
    encoding: "utf8",
    env: { ...process.env, HOME: f.home },
  });
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.comparison.skills[0].status, "match");
});

test("comparison respects executable permissions on POSIX and content on all platforms", (t) => {
  const f = fixture(t);
  const installed = installCopy(f);
  const file = "scripts/check.mjs";
  chmodSync(path.join(f.packageSkill, file), 0o755);
  chmodSync(path.join(installed, file), 0o644);
  const report = diagnose({ ...f.options, compare: f.packageRoot });
  assert.equal(report.ok, process.platform === "win32");
  assert.deepEqual(report.comparison.skills[0].files.different, process.platform === "win32" ? [] : [file]);
});
