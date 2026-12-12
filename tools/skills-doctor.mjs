#!/usr/bin/env node
// Read-only discovery for generic Agentic Skills installations. It never installs,
// changes a home directory, launches a host client, reads credentials or uses a network.
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AGENTIC_NAMES, HOSTS, pluginSkillsRoot, projectSkillCandidates, resolveSibling } from "./codex-compatibility.mjs";

export { AGENTIC_NAMES, HOSTS, pluginSkillsRoot, projectSkillCandidates, resolveSibling };

const fail = (message) => { throw new Error(message); };
const real = (value) => { try { return realpathSync(value); } catch { return path.resolve(value); } };
const present = (file) => { try { lstatSync(file); return true; } catch (error) { if (error.code === "ENOENT") return false; throw error; } };
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const inside = (base, child) => {
  const relative = path.relative(real(base), real(child));
  return !relative || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
};
export const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

function manifestFiles(root, host) {
  const ordered = host === "claude"
    ? [path.join(root, ".claude-plugin", "plugin.json"), path.join(root, "plugin.json"), path.join(root, ".codex-plugin", "plugin.json")]
    : [path.join(root, "plugin.json"), path.join(root, ".codex-plugin", "plugin.json"), path.join(root, ".claude-plugin", "plugin.json")];
  return [...new Set(ordered)];
}

function readManifest(root, host) {
  for (const file of manifestFiles(root, host)) {
    if (!present(file)) continue;
    try {
      const manifest = readJson(file);
      return {
        path: file,
        version: manifest && typeof manifest.version === "string" ? manifest.version : null,
        manifest,
        error: null,
      };
    } catch (error) {
      return { path: file, version: null, manifest: null, error: error.message };
    }
  }
  return null;
}

function pluginInventory({ host, home, env, projectRoot, pluginRoot }) {
  const roots = [], issues = [], inactive = [];
  if (pluginRoot) {
    const root = path.resolve(pluginRoot);
    const manifest = readManifest(root, host);
    if (manifest?.error) issues.push(`${manifest.path}: ${manifest.error}`);
    roots.push({ path: root, activation: "explicit", manifest_version: manifest?.version ?? null, manifest_sha: null });
  }
  if (host !== "claude") return { roots, issues, inactive, discovery: pluginRoot ? "explicit" : "explicit-plugin-root-required" };
  const config = path.resolve(env.CLAUDE_CONFIG_DIR || path.join(home, ".claude"));
  const registry = path.join(config, "plugins", "installed_plugins.json");
  if (!present(registry)) return { roots, issues, inactive, registry, discovery: "manifest-absent" };
  try {
    const manifest = readJson(registry);
    if (manifest.version !== 2 || !manifest.plugins || typeof manifest.plugins !== "object" || Array.isArray(manifest.plugins)) fail("expected installed_plugins.json version 2 with a plugins map");
    const enabled = {};
    const settings = [path.join(config, "settings.json"), ...(projectRoot ? [path.join(projectRoot, ".claude", "settings.json"), path.join(projectRoot, ".claude", "settings.local.json")] : [])];
    for (const file of settings) {
      if (!present(file)) continue;
      const value = readJson(file).enabledPlugins;
      if (value === undefined) continue;
      if (!value || typeof value !== "object" || Array.isArray(value) || Object.values(value).some((entry) => typeof entry !== "boolean")) fail(`invalid enabledPlugins in ${file}`);
      Object.assign(enabled, value);
    }
    for (const [id, entries] of Object.entries(manifest.plugins)) {
      if (!Array.isArray(entries)) fail(`plugin ${id}: expected installation array`);
      for (const entry of entries) {
        if (!entry || typeof entry !== "object" || !["user", "project", "local"].includes(entry.scope)) fail(`plugin ${id}: invalid installation scope`);
        if (entry.scope !== "user" && (!projectRoot || typeof entry.projectPath !== "string" || !inside(entry.projectPath, projectRoot))) continue;
        if (enabled[id] !== true) { inactive.push({ id, reason: enabled[id] === false ? "disabled" : "activation-unverified" }); continue; }
        if (typeof entry.installPath !== "string" || !path.isAbsolute(entry.installPath)) fail(`active plugin ${id}: installPath must be absolute`);
        const pluginManifest = readManifest(entry.installPath, host);
        if (pluginManifest?.error) issues.push(`${pluginManifest.path}: ${pluginManifest.error}`);
        roots.push({ path: entry.installPath, activation: "enabled-manifest", plugin_id: id, scope: entry.scope,
          manifest_version: entry.version ?? pluginManifest?.version ?? null, manifest_sha: entry.gitCommitSha ?? null });
      }
    }
  } catch (error) { issues.push(`${registry}: ${error.message}`); }
  return { roots, issues, inactive, registry, discovery: "installed_plugins+enabledPlugins" };
}

export function gitSource(directory, cache = new Map()) {
  if (cache.has(directory)) return cache.get(directory);
  const run = (args) => {
    const result = spawnSync("git", ["--no-optional-locks", "-C", directory, "rev-parse", ...args], {
      encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 5000,
      env: { ...process.env, GIT_OPTIONAL_LOCKS: "0" },
    });
    return result.status === 0 ? result.stdout.trim() : null;
  };
  const root = run(["--show-toplevel"]), sha = root ? run(["HEAD"]) : null;
  const result = { repository: root, sha: /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha ?? "") ? sha : null };
  cache.set(directory, result);
  return result;
}

export function inspectCandidate(candidate, name, host) {
  if (!present(candidate.path)) return null;
  try {
    const variable = `${name.replaceAll("-", "_").toUpperCase()}_DIR`;
    const resolved = resolveSibling({ name, host, env: { [variable]: candidate.path } });
    return { ...candidate, valid: true, symlink: lstatSync(candidate.path).isSymbolicLink(), real_path: resolved, skill_sha256: sha256(readFileSync(path.join(resolved, "SKILL.md"))) };
  } catch (error) { return { ...candidate, valid: false, reason: error.message }; }
}

export function inspectInstallation(name, options, plugins, gitCache = new Map()) {
  const variable = `${name.replaceAll("-", "_").toUpperCase()}_DIR`;
  const { host, env = process.env, projectRoot, skillDir, pluginRoot } = options;
  const declared = [];
  const add = (tier, candidate, extra = {}) => declared.push({ tier, path: path.resolve(candidate), ...extra });
  if (env[variable]) add("explicit", env[variable]);
  if (skillDir) add("adjacent", path.join(skillDir, "..", name));
  for (const candidate of projectSkillCandidates(projectRoot, name, host)) add("project", candidate);
  for (const root of options.globalRoots ?? HOSTS[host].globalSkills(options.home, env)) add("global", path.join(root, name));
  const pluginErrors = [];
  for (const plugin of plugins.roots) {
    try { add("plugin", path.join(pluginSkillsRoot(plugin.path, host), name), { plugin }); }
    catch (error) { pluginErrors.push(error.message); }
  }
  const unique = new Map();
  for (const candidate of declared) {
    const key = `${candidate.tier}:${candidate.path}`;
    if (!unique.has(key)) unique.set(key, candidate); // Keep explicit plugin selection ahead of its manifest alias.
  }
  const candidates = [...unique.values()].map((candidate) => inspectCandidate(candidate, name, host)).filter(Boolean);
  const byRealPath = new Map();
  for (const candidate of candidates.filter((candidate) => candidate.valid)) {
    if (!byRealPath.has(candidate.real_path)) byRealPath.set(candidate.real_path, []);
    byRealPath.get(candidate.real_path).push(candidate);
  }
  const duplicateGroups = [...byRealPath.values()]
    .map((same) => ({ real_path: same[0].real_path, aliases: same.map((candidate) => candidate.path), tiers: [...new Set(same.map((candidate) => candidate.tier))], skill_sha256: same[0].skill_sha256 }));
  const finish = (status, selected, issues) => {
    const selectedPath = selected?.real_path ?? null;
    const groups = duplicateGroups.map((group) => ({ ...group, active: selectedPath !== null && group.real_path === selectedPath }));
    const shadowed = selectedPath
      ? candidates.filter((candidate) => candidate.valid && candidate.real_path !== selectedPath).map((candidate) => ({ ...candidate, active: false }))
      : [];
    return {
      name,
      status,
      selected: selected ? { ...selected, active: true, source: gitSource(selected.real_path, gitCache) } : null,
      duplicates: groups.length > 1 ? groups : [],
      aliases: groups.filter((group) => group.aliases.length > 1),
      shadowed,
      invalid: candidates.filter((candidate) => !candidate.valid),
      issues,
    };
  };
  if (env[variable] && !candidates.some((candidate) => candidate.tier === "explicit" && candidate.valid)) return finish("invalid", null, [`invalid explicit ${variable}: ${env[variable]}`]);
  for (const tier of ["explicit", "adjacent", "project", "global", "plugin"]) {
    let matching = candidates.filter((candidate) => candidate.tier === tier && candidate.valid);
    if (tier === "plugin" && pluginRoot) matching = matching.filter((candidate) => candidate.plugin.activation === "explicit");
    // HOSTS orders global roots explicitly (configured/home before system/fallback).
    // Preserve that contract while reporting shadowed copies below.
    if (tier === "global" && matching.length) matching = [matching[0]];
    const distinct = [...new Map(matching.map((candidate) => [candidate.real_path, candidate])).values()];
    if (distinct.length > 1) return finish("ambiguous", null, [`multiple ${tier} installations; select ${variable} explicitly`]);
    if (distinct.length === 1) return finish("resolved", distinct[0], []);
  }
  return finish("missing", null, [`missing ${name}`, ...pluginErrors]);
}

function posix(relative) { return relative.split(path.sep).join("/"); }

function inventoryTree(root) {
  const files = new Map(), errors = [], seenDirectories = new Set();
  const addFile = (file, relative, stat) => {
    try {
      const bytes = readFileSync(file);
      files.set(posix(relative), { sha256: sha256(bytes), executable: process.platform !== "win32" && Boolean(stat.mode & 0o111) });
    } catch (error) { errors.push(`${posix(relative)}: ${error.message}`); }
  };
  const walk = (directory, relative) => {
    let canonical;
    try { canonical = realpathSync(directory); } catch (error) { errors.push(`${posix(relative) || "."}: ${error.message}`); return; }
    if (seenDirectories.has(canonical)) return;
    seenDirectories.add(canonical);
    let entries;
    try { entries = readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)); }
    catch (error) { errors.push(`${posix(relative) || "."}: ${error.message}`); return; }
    for (const entry of entries) {
      const file = path.join(directory, entry.name);
      const child = relative ? path.join(relative, entry.name) : entry.name;
      try {
        const stat = lstatSync(file);
        if (stat.isSymbolicLink()) {
          const target = realpathSync(file);
          const targetStat = statSync(target);
          if (targetStat.isDirectory()) walk(file, child);
          else if (targetStat.isFile()) addFile(file, child, targetStat);
          else errors.push(`${posix(child)}: target is not a regular file or directory`);
        } else if (stat.isDirectory()) walk(file, child);
        else if (stat.isFile()) addFile(file, child, stat);
        else errors.push(`${posix(child)}: unsupported filesystem entry`);
      } catch (error) { errors.push(`${posix(child)}: ${error.message}`); }
    }
  };
  walk(root, "");
  return { files, errors };
}

function manifestFromSelected(skill, host) {
  if (!skill.selected) return null;
  if (skill.selected.plugin?.path) {
    const manifest = readManifest(skill.selected.plugin.path, host);
    if (manifest) return manifest;
    if (skill.selected.plugin.manifest_version !== null && skill.selected.plugin.manifest_version !== undefined) {
      return { path: null, version: String(skill.selected.plugin.manifest_version), manifest: null, error: null };
    }
  }
  let current = skill.selected.real_path;
  for (let depth = 0; depth < 5; depth++) {
    const manifest = readManifest(current, host);
    if (manifest) return manifest;
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return null;
}

function compareVersion(expected, observed, applicable) {
  const expectedVersion = expected?.version ?? null;
  const observedVersion = observed?.version ?? null;
  const base = {
    expected: expectedVersion,
    observed: observedVersion,
    expected_manifest: expected?.path ?? null,
    observed_manifest: observed?.path ?? null,
  };
  if (expected?.error) return { ...base, status: "invalid-expected", error: expected.error };
  if (!expectedVersion) return { ...base, status: "not-declared" };
  if (!applicable) return { ...base, status: "not-applicable" };
  if (observed?.error) return { ...base, status: "invalid-observed", error: observed.error };
  if (!observedVersion) return { ...base, status: "missing-observed" };
  return { ...base, status: expectedVersion === observedVersion ? "match" : "different" };
}

function compareSkill(skill, packageRoot, expectedManifest, host) {
  const expectedRoot = path.join(packageRoot, "skills", skill.name);
  const selected = skill.selected;
  const expectedExists = present(expectedRoot);
  const files = { missing: [], extra: [], different: [] };
  const errors = [];
  let expectedInventory = null, installedInventory = null;
  if (expectedExists) expectedInventory = inventoryTree(expectedRoot);
  else errors.push(`package skill is missing: ${expectedRoot}`);
  if (selected) installedInventory = inventoryTree(selected.real_path);
  else errors.push("no active installation was selected");
  if (expectedInventory && installedInventory) {
    const expectedFiles = [...expectedInventory.files.keys()].sort();
    const installedFiles = [...installedInventory.files.keys()].sort();
    const installedSet = new Set(installedFiles), expectedSet = new Set(expectedFiles);
    files.missing = expectedFiles.filter((file) => !installedSet.has(file));
    files.extra = installedFiles.filter((file) => !expectedSet.has(file));
    files.different = expectedFiles.filter((file) => {
      const expected = expectedInventory.files.get(file), actual = installedInventory.files.get(file);
      return actual && (expected.sha256 !== actual.sha256 || expected.executable !== actual.executable);
    });
    errors.push(...expectedInventory.errors.map((error) => `expected: ${error}`), ...installedInventory.errors.map((error) => `installed: ${error}`));
  }
  const observedManifest = manifestFromSelected(skill, host);
  const applicableVersion = Boolean(selected && (selected.tier === "plugin" || observedManifest));
  const version = compareVersion(expectedManifest, observedManifest, applicableVersion);
  const versionBad = ["invalid-expected", "invalid-observed", "missing-observed", "different"].includes(version.status);
  if (versionBad) errors.push(`version ${version.status}: expected ${version.expected ?? "none"}, observed ${version.observed ?? "none"}`);
  const unavailable = !expectedExists || !selected;
  const different = files.missing.length || files.extra.length || files.different.length || errors.length || versionBad;
  const status = unavailable ? (!expectedExists ? "missing-package" : "unavailable") : different ? "different" : "match";
  let actionable = null;
  if (status !== "match") {
    if (!selected) actionable = `Install or enable ${skill.name}, then rerun the comparison.`;
    else if (!expectedExists) actionable = `Provide the package skill at ${expectedRoot}, then rerun the comparison.`;
    else actionable = `Reinstall or relink ${skill.name} from the package root and rerun the comparison; inspect missing, extra and different files before changing a shadowed copy.`;
  }
  return {
    name: skill.name,
    status,
    active_source: selected ? { path: selected.path, real_path: selected.real_path, tier: selected.tier, symlink: selected.symlink } : null,
    expected_root: expectedRoot,
    installed_root: selected?.real_path ?? null,
    files,
    version,
    errors,
    actionable,
  };
}

export function compareInstallation(skills, { compare, host }) {
  const packageRoot = path.resolve(compare);
  const packageManifest = readManifest(packageRoot, host);
  const results = skills.map((skill) => compareSkill(skill, packageRoot, packageManifest, host));
  return {
    package_root: packageRoot,
    package_manifest: packageManifest ? { path: packageManifest.path, version: packageManifest.version, error: packageManifest.error } : null,
    ok: results.every((result) => result.status === "match"),
    skills: results,
  };
}

export function diagnose(options = {}) {
  const { host = "codex", home = os.homedir(), env = process.env, projectRoot, skillDir, pluginRoot } = options;
  if (!HOSTS[host]) fail("host: expected codex or claude");
  const names = [...new Set(options.names ?? AGENTIC_NAMES)];
  if (!names.length || names.some((name) => typeof name !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(name))) fail("invalid skill name");
  if (options.compare !== undefined && (typeof options.compare !== "string" || !options.compare.trim())) fail("compare: expected a package root");
  const resolvedOptions = { ...options, host, home: path.resolve(home), env,
    projectRoot: projectRoot ? path.resolve(projectRoot) : undefined, skillDir: skillDir ? path.resolve(skillDir) : undefined,
    pluginRoot: pluginRoot ? path.resolve(pluginRoot) : undefined };
  const plugins = pluginInventory(resolvedOptions), gitCache = new Map();
  const skills = names.map((name) => inspectInstallation(name, resolvedOptions, plugins, gitCache));
  const comparison = options.compare === undefined ? null : compareInstallation(skills, { compare: options.compare, host });
  return {
    ok: skills.every((skill) => skill.status === "resolved") && !plugins.issues.length && (comparison?.ok ?? true),
    host, project_root: resolvedOptions.projectRoot ?? null, home: resolvedOptions.home, skills, plugins,
    comparison, read_only: true, live_session_selection_verified: false,
  };
}

export function parseDoctorArgs(argv, { allowProfile = false, allowUi = false } = {}) {
  const parsed = {}, names = [];
  const fields = { "--host": "host", "--project": "projectRoot", "--skill-dir": "skillDir", "--home": "home", "--plugin-root": "pluginRoot", "--compare": "compare" };
  if (allowProfile) fields["--profile"] = "profile";
  for (let index = 0; index < argv.length; index++) {
    const flag = argv[index];
    if (flag === "--ui" && allowUi) { if (parsed.ui) fail("duplicate --ui"); parsed.ui = true; continue; }
    if (flag !== "--skill" && !Object.hasOwn(fields, flag)) fail(`unknown flag: ${flag}`);
    const value = argv[++index];
    if (!value || value.startsWith("--")) fail(`missing value: ${flag}`);
    if (flag === "--skill") names.push(value);
    else { const key = fields[flag]; if (parsed[key] !== undefined) fail(`duplicate ${flag}`); parsed[key] = value; }
  }
  if (!parsed.host) fail("--host is required; do not infer an active host from installed folders");
  return { options: parsed, names };
}

export function doctorMain(argv) {
  if (argv.length === 1 && argv[0] === "--help") return { ok: true, help: "skills-doctor.mjs --host codex|claude [--project DIR] [--skill-dir DIR] [--home DIR] [--plugin-root DIR] [--skill NAME] [--compare PACKAGE_ROOT]" };
  const { options, names } = parseDoctorArgs(argv);
  return diagnose({ ...options, ...(names.length ? { names } : {}) });
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try { const result = doctorMain(process.argv.slice(2)); console.log(JSON.stringify(result)); process.exitCode = result.ok ? 0 : 1; }
  catch (error) { console.log(JSON.stringify({ ok: false, error: error.message })); process.exitCode = 2; }
}
