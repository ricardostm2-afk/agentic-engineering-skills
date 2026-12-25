// Validate every SKILL.md's frontmatter and references from the repository root: node --test.
// Plugin manifest validation alone cannot catch broken skill frontmatter.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = path.join(ROOT, "skills");

// These skills use single-line values or indented folded text.
export function readFrontmatter(text) {
  const lines = text.split("\n");
  if (lines[0] !== "---") return { error: "does not start with ---" };
  const end = lines.indexOf("---", 1);
  if (end < 0) return { error: "frontmatter has no closing ---" };
  const fields = {};
  let current = null;
  for (const line of lines.slice(1, end)) {
    const m = /^([A-Za-z][\w-]*):(?: (.*))?$/.exec(line);
    if (m) {
      const value = (m[2] ?? "").trim();
      if (value === ">-" || value === ">" || value === "|") {
        current = m[1];
        fields[current] = "";
      } else {
        if (/^[[{]/.test(value) && !/[\]}]$/.test(value)) return { error: m[1] + ": unclosed YAML value" };
        if (/^["']/.test(value) && value.at(-1) !== value[0]) return { error: m[1] + ": unclosed quotes" };
        fields[m[1]] = value;
        current = null;
      }
    } else if (current && /^\s+\S/.test(line)) fields[current] += (fields[current] ? " " : "") + line.trim();
    else if (line.trim() !== "") return { error: "unexpected frontmatter line: " + line };
  }
  return { fields };
}

const folders = readdirSync(SKILLS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);

test("eleven skills, each with SKILL.md", () => {
  assert.deepEqual(folders.sort(), [
    "agentic-analysis-optimization", "agentic-architecture", "agentic-ci-audit", "agentic-code-review",
    "agentic-design", "agentic-explain", "agentic-feature", "agentic-fix", "agentic-implement",
    "agentic-project", "agentic-tool-design",
  ]);
  for (const p of folders) assert.ok(existsSync(path.join(SKILLS, p, "SKILL.md")), p + ": missing SKILL.md");
});

function markdownIn(folder) {
  const result = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.name.endsWith(".md")) result.push(p);
    }
  };
  walk(path.join(SKILLS, folder));
  return result;
}

const CITATION = /(?:<(agentic-[a-z-]+)>\/)?(references|assets)\/([\w./-]+\.md)/g;
function missingCitations(text, owner) {
  const missing = [];
  for (const m of text.matchAll(CITATION)) {
    const sibling = m[1] ?? owner;
    if (!existsSync(path.join(SKILLS, sibling, m[2], m[3]))) missing.push(sibling + "/" + m[2] + "/" + m[3]);
  }
  return missing;
}

// A sibling placeholder requires a paragraph stating where to find it, starting with its env var.
export function siblingsWithoutRule(texts, skillMd, owner) {
  const used = new Set();
  for (const text of texts) for (const m of text.matchAll(/<(agentic-[a-z-]+)>/g)) if (m[1] !== owner) used.add(m[1]);
  const variable = (name) => "$AGENTIC_" + name.slice("agentic-".length).toUpperCase().replaceAll("-", "_") + "_DIR";
  const paragraphs = skillMd.split(/\n\s*\n/);
  return [...used].sort().filter((name) => !paragraphs.some((p) => p.includes(variable(name)) && p.includes("<" + name + ">")));
}

for (const p of folders) {
  const text = readFileSync(path.join(SKILLS, p, "SKILL.md"), "utf8");
  test(p + ": valid name and description are the only frontmatter fields", () => {
    const { fields, error } = readFrontmatter(text);
    assert.equal(error, undefined, error);
    assert.deepEqual(Object.keys(fields).sort(), ["description", "name"]);
    assert.equal(fields.name, p, "name differs from folder");
    assert.match(fields.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(fields.name.length <= 64);
    assert.ok(fields.description.length > 0 && fields.description.length <= 1024, "description has " + fields.description.length + " characters");
    assert.doesNotMatch(fields.description, /[<>]/, "description contains < or >");
  });
  test(p + ": every references/ and assets/ markdown citation resolves", () => {
    const missing = [];
    for (const file of markdownIn(p)) for (const citation of missingCitations(readFileSync(file, "utf8"), p)) missing.push(path.relative(SKILLS, file) + " → " + citation);
    assert.deepEqual(missing, []);
  });
  test(p + ": each sibling placeholder has its lookup rule and $AGENTIC_…_DIR", () => {
    assert.deepEqual(siblingsWithoutRule(markdownIn(p).map((f) => readFileSync(f, "utf8")), text, p), []);
  });
  test(p + ": SKILL.md has at most 500 lines (specification recommendation)", () => {
    const count = text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
    assert.ok(count <= 500, "SKILL.md has " + count + " lines");
  });
}

test("cross-skill citations resolve in the sibling folder (control)", () => {
  assert.deepEqual(missingCitations("<agentic-code-review>/assets/reviewer-brief.template.md", "agentic-feature"), []);
  assert.deepEqual(missingCitations("assets/reviewer-brief.template.md", "agentic-feature"), ["agentic-feature/assets/reviewer-brief.template.md"]);
});
test("siblingsWithoutRule requires the complete rule in one paragraph (control)", () => {
  const brief = "<agentic-implement>/references/preferences.md and <agentic-code-review>/assets/x.md";
  const rule = "Sibling <agentic-implement> is the first folder among $AGENTIC_IMPLEMENT_DIR and the neighboring folder.";
  assert.deepEqual(siblingsWithoutRule([brief], "$AGENTIC_DESIGN_DIR", "agentic-code-review"), ["agentic-implement"]);
  assert.deepEqual(siblingsWithoutRule([brief], "Never use $AGENTIC_IMPLEMENT_DIR.\n\nUse <agentic-implement>.", "agentic-code-review"), ["agentic-implement"]);
  assert.deepEqual(siblingsWithoutRule([brief], rule, "agentic-code-review"), []);
});
test("review templates live only in agentic-code-review", () => {
  assert.ok(!existsSync(path.join(SKILLS, "agentic-feature", "assets", "reviewer-brief.template.md")));
  assert.ok(!existsSync(path.join(SKILLS, "agentic-project", "assets", "REVIEW.template.md")));
  for (const file of ["reviewer-brief.template.md", "REVIEW.template.md"]) assert.ok(existsSync(path.join(SKILLS, "agentic-code-review", "assets", file)), "missing " + file);
});

const read = (...parts) => readFileSync(path.join(SKILLS, ...parts), "utf8");
const LESSON_LINE = /\x60- <yyyy-mm-dd> · <area> · type: [^\x60\n]+\x60/g;
test("lesson writers share one docs/lessons.md line format, including type", () => {
  const format = (...parts) => read(...parts).match(LESSON_LINE) ?? [];
  const step7 = read("agentic-feature", "SKILL.md").split("## Step 7")[1];
  assert.match(step7, /lesson in[^]*<agentic-code-review>\/references\/learning\.md/);
  for (const file of markdownIn("agentic-feature")) assert.deepEqual(readFileSync(file, "utf8").match(LESSON_LINE), null, path.relative(SKILLS, file) + " copies the format");
  const sites = {
    project: format("agentic-project", "references", "phase-8.md"),
    learning: format("agentic-code-review", "references", "learning.md"),
    evaluation: format("agentic-code-review", "assets", "eval-case.template.md"),
  };
  for (const [name, found] of Object.entries(sites)) {
    assert.equal(found.length, 1, name + ": missing or repeated format");
    assert.match(found[0], /type: <escaped\|repeated>/, name + ": missing lesson types");
  }
  const [first, ...rest] = Object.values(sites).map((a) => a[0]);
  for (const other of rest) assert.equal(other, first);
});

const REVIEW_ONLY = /range-diff|verdict|deduplic/i;
export function reviewCopies(files) {
  return files.flatMap((file) => readFileSync(file, "utf8").split("\n").flatMap((line, i) => REVIEW_ONLY.test(line) ? [path.relative(SKILLS, file) + ":" + (i + 1)] : []));
}
test("agentic-feature and agentic-project do not repeat review rules", () => {
  assert.deepEqual(reviewCopies([...markdownIn("agentic-feature"), ...markdownIn("agentic-project")]), []);
  assert.ok(reviewCopies(markdownIn("agentic-code-review")).length > 0, "control: review markers missing from their source");
});
test("agentic-feature calls agentic-code-review in step 6; project points to it", () => {
  const feature = read("agentic-feature", "SKILL.md");
  const step6 = feature.slice(feature.indexOf("## Step 6"), feature.indexOf("## Step 7"));
  assert.match(step6, /sibling \x60agentic-code-review\x60/);
  assert.match(step6, /read\/follow its \x60SKILL\.md\x60/);
  assert.match(read("agentic-feature", "references", "review-and-delivery.md"), /<agentic-code-review>\/references\/panel-and-rounds\.md/);
  assert.match(read("agentic-project", "references", "skills-map.md"), /^\| Code review.*\x60agentic-code-review\x60/m);
  assert.match(read("agentic-project", "assets", "AGENTS.template.md"), /review uses \x60agentic-code-review\x60/);
  assert.match(read("agentic-project", "assets", "AGENTS.template.md"), /Add REVIEW\.md only if it exists/);
});

const DESIGN_ONLY = /Recognizable by|slop-ok-block|\bB1–B2\d\b/;
export function designCopies(files) {
  return files.flatMap((file) => readFileSync(file, "utf8").split("\n").flatMap((line, i) => DESIGN_ONLY.test(line) ? [path.relative(SKILLS, file) + ":" + (i + 1)] : []));
}
test("agentic-feature routes UI decisions and sends only selected writer/review capsules", () => {
  assert.match(featureStep(2), /<agentic-design>\/references\/ui-questions\.md/);
  assert.match(featureStep(3), /sibling \x60agentic-design\x60/);
  assert.match(featureStep(3), /settled correction → targeted adjustment; approved direction/);
  assert.match(featureStep(0), /references\/targeted-adjustment\.md/);
  assert.match(featureStep(3), /<agentic-design>\/SKILL\.md/);
  assert.match(featureStep(5), /exact build\/targeted capsule/);
  assert.match(featureStep(6), /references\/review-mode\.md/);
  const brief = read("agentic-feature", "assets", "agent-brief.template.md");
  assert.match(brief, /references\/build-mode\.md/);
  assert.match(brief, /node <agentic-design>\/scripts\/detect-slop\.mjs --diff/);
  assert.ok(!existsSync(path.join(SKILLS, "agentic-feature", "scripts")), "detector belongs only to design");
  assert.deepEqual(designCopies(markdownIn("agentic-feature")), []);
  assert.ok(designCopies(markdownIn("agentic-design")).length > 0);
});

// Resume cards have fixed declarations; their generator validates source integrity.
const WITH_CARD = ["agentic-feature/SKILL.md", "agentic-fix/SKILL.md"];
const hasCard = (file) => WITH_CARD.includes(path.relative(SKILLS, file).split(path.sep).join("/"));
export function linesOutsideCard(text, withCard = false) {
  const result = [];
  let state = withCard ? "before" : "none";
  let separator = false;
  text.split("\n").forEach((line, i) => {
    if (state === "inside") { if (line.trim() === "<!-- card:end -->") { state = "after"; separator = true; } return; }
    if (state === "before" && line.startsWith("<!-- card:start")) { state = "inside"; return; }
    if (separator && line.trim() === "") { separator = false; return; }
    separator = false;
    result.push([line, i + 1]);
  });
  assert.ok(state !== "inside", "card lacks <!-- card:end -->");
  return result;
}
function featureStep(n) {
  const feature = read("agentic-feature", "SKILL.md");
  return feature.slice(feature.indexOf("## Step " + n), feature.indexOf(n === 7 ? "\n## " : "## Step " + (n + 1), feature.indexOf("## Step " + n) + 1));
}
test("agentic-feature: entrypoint has at most 300 lines, counting all instructions", () => {
  const text = read("agentic-feature", "SKILL.md");
  const count = text.trimEnd().split("\n").length;
  assert.ok(count <= 300, count + " lines");
});
test("agentic-feature checkpoints resolve only outstanding material decisions or authorization", () => {
  assert.match(featureStep(2), /Checkpoint 1[^]*unresolved answer[^]*empty\s+frontier continues without an interview/);
  assert.match(featureStep(3), /Checkpoint 2[^]*human\/delegated choice/);
  assert.match(featureStep(4), /Complete gate[^]*authorization covering it is missing/);
  assert.match(featureStep(4), /Standard notice[^]*then proceed/);
  assert.match(featureStep(4), /Plan only[^]*deliver and stop/);
  assert.match(featureStep(4), /Existing approval\/delegation counts/);
  const spec = read("agentic-feature", "references", "spec-kit.md");
  assert.match(spec, /Reuse authorization already given/);
  assert.match(spec, /does not require an installation question or block work/);
});

const MODEL_TABLE = /Sonnet|Opus|Haiku|gpt-\d|model_reasoning_effort|effort (xhigh|max|medium)/i;
export function modelsOutside(files) {
  return files.flatMap((file) => readFileSync(file, "utf8").split("\n").map((line, i) => [line, i + 1]).filter(([line]) => MODEL_TABLE.test(line)).map(([, n]) => path.relative(SKILLS, file) + ":" + n));
}
test("agentic-feature points to choosing-the-agent.md §1–§4 without its own model table", () => {
  assert.match(featureStep(5), /<agentic-implement>\/references\/choosing-the-agent\.md\x60 §1–§4/);
  assert.match(read("agentic-feature", "references", "implementation.md"), /Claude subagent[^]*Codex job[^]*launcher[^]*codex exec/);
  assert.deepEqual(modelsOutside(markdownIn("agentic-feature")), []);
  assert.ok(modelsOutside([path.join(SKILLS, "agentic-implement", "references", "choosing-the-agent.md")]).length > 0, "control: source lacks model table");
});
test("agentic-feature's brief loads agentic-implement instead of repeating its process", () => {
  const brief = read("agentic-feature", "assets", "agent-brief.template.md");
  assert.match(brief, /Load \x60agentic-implement\x60 \(Codex: \x60\$agentic-implement\x60\)/);
  assert.match(brief.replace(/^<!--[\s\S]*?-->\n*/, ""), /^<project job launcher header/);
  for (const pattern of [/status: done/, /## Final report/, /git add/, /--no-verify/, /## Scope questions/]) assert.doesNotMatch(brief, pattern, "brief repeats implementation process");
});

// Authorization belongs to the implementation skill; briefs carry the human-order channel.
test("agentic-implement step 7 requires a human order for push, deploy and production; no hook bypass or history rewrite", () => {
  const step7 = section(read("agentic-implement", "SKILL.md"), "## 7. ");
  assert.doesNotMatch(step7, /[Nn]ever push\b/);
  assert.match(step7, /Push, deploy or production access only when the brief's \x60human order:\x60 line requests it, and only for that task/);
  assert.match(step7, /Same rule for Claude and Codex/);
  assert.match(step7, /launcher supplies the order in a dedicated block[^]*only that block's order counts/);
  const brief = read("agentic-feature", "assets", "agent-brief.template.md");
  assert.match(brief, /^human order: </m);
  assert.match(brief, /Its process, limits and delivery apply/);
  assert.doesNotMatch(brief, /Without an order, commits stay on the branch/);
  const fix = read("agentic-fix", "assets", "fix-brief.template.md");
  assert.match(fix, /^human order: \{\{/m);
  assert.match(fix, /Without an order, commits stay on the branch[^]*push, deploy and production belong to the orchestrator/);
  assert.match(read("agentic-fix", "SKILL.md"), /sensitive zone, actual\s+human order/);
  assert.match(step7, /[Nn]ever \x60--no-verify\x60/);
  assert.match(step7, /never rewrite history \([^)]*rebase[^)]*amend[^)]*force-push[^)]*\)/);
  assert.match(step7, /orchestrator[^.]*integrates|integrates[^.]*orchestrator/);
  const rules = read("agentic-project", "assets", "AGENTS.template.md");
  assert.match(rules, /authorization for production deployment/);
  assert.match(rules, /carry existing authorization forward/);
  assert.match(rules, /preserve checks and\s+other people's work/);
});
test("agentic-implement owns timeout and child-process rules; feature delivery points there", () => {
  const tests = read("agentic-implement", "references", "tests.md").replace(/\s+/g, " ");
  assert.match(tests, /timeout[^.]*at least 2×/i);
  assert.match(tests, /Registered child[^.]*register child termination before starting it/i);
  assert.match(tests, /teardown/);
  assert.match(tests, /orphan child hangs the suite/);
  assert.match(read("agentic-implement", "SKILL.md"), /child processes[^]*\x60references\/tests\.md\x60/);
  const trap = read("agentic-feature", "references", "review-and-delivery.md").match(/^9\. \*\*Tight timeouts[^]*?(?=^10\. )/m)?.[0] ?? "";
  assert.match(trap, /<agentic-implement>\/references\/tests\.md/);
  assert.doesNotMatch(trap, /≥ 2×|teardown/);
});
test("agentic-feature: job prompt is launcher rules plus the brief, by pointer", () => {
  const implementation = read("agentic-feature", "references", "implementation.md").replace(/\s+/g, " ");
  assert.match(implementation, /Prepended common launcher rules plus brief by pointer/);
  assert.match(implementation, /as project AGENTS\.md\/CLAUDE\.md specifies/);
  assert.match(implementation, /launcher rules plus brief by pointer/);
  const brief = read("agentic-feature", "assets", "agent-brief.template.md");
  assert.match(brief, /Project rules: \x60[^\x60]*(?:AGENTS|CLAUDE)\.md[^\x60]*\x60/);
  assert.match(brief, /launcher rules: \x60<path or none>\x60/);
  assert.match(brief, /common job rules[^]*rules plus this brief by pointer; do not copy/);
});
test("agentic-feature: brief supports launcher board registration and title format", () => {
  const brief = read("agentic-feature", "assets", "agent-brief.template.md");
  assert.match(brief, /^<lane title[^\n]*Task <n> — <name>/m);
  const board = brief.split("\n## Board")[1];
  assert.match(board, /Launcher registers each job on board[^]*agent does not register/);
  assert.match(board, /^item: <id[^>]*>$/m);
  assert.match(board, /Otherwise[^]*register per README beside CLI/);
  assert.ok(board.indexOf("agent heartbeat") > board.indexOf("Otherwise"));
  assert.match(board, /Choose launch case/);
  assert.match(board, /Otherwise\*\* \(subagent or non-registering launcher\)/);
});

export function fixedText(template) {
  return template.replace(/^<!--[\s\S]*?-->\n?/, "").replace(/\{\{[\s\S]*?\}\}/g, "");
}
test("AGENTS.md and REVIEW.md templates fit their byte budgets", () => {
  const fixed = Buffer.byteLength(fixedText(read("agentic-project", "assets", "AGENTS.template.md")));
  assert.ok(fixed <= 3200, "AGENTS.template.md fixed text: " + fixed + " bytes");
  const review = Buffer.byteLength(read("agentic-code-review", "assets", "REVIEW.template.md"));
  assert.ok(review <= 3000, "REVIEW.template.md: " + review + " bytes");
});
test("fixedText removes the comment and placeholders (control)", () => {
  assert.equal(fixedText("<!-- long\nnote -->\n# A\n{{x}} b {{y\nz}}c\n"), "# A\n b c\n");
});
test("frontmatter reader rejects broken input (control)", () => {
  assert.ok(readFrontmatter("---\nname: [broken\ndescription: x\n---\n").error);
  assert.ok(readFrontmatter("---\nname: a\ndescription: x\n").error);
  assert.ok(readFrontmatter("name: a\n").error);
  assert.equal(readFrontmatter("---\nname: a\ndescription: >-\n  one\n  two\n---\n").fields.description, "one two");
});
test("agentic-implement: preferences.md contains Code and Product text only, with a design-sibling rule", () => {
  const file = path.join(SKILLS, "agentic-implement", "references", "preferences.md");
  assert.ok(existsSync(file));
  const text = readFileSync(file, "utf8");
  assert.deepEqual(text.split("\n").filter((line) => line.startsWith("## ")), ["## Code", "## Product text"]);
  assert.match(text, /\x60<agentic-design>\x60 is the sibling skill/);
});
test("agentic-feature: research needs a material gap and reuses valid local evidence", () => {
  const when = section(read("agentic-feature", "references", "current-research.md"), "## When, limits and location");
  assert.match(when, /Before searching, name the unresolved question/);
  assert.match(when, /local evidence settles it/);
  assert.match(when, /Do not create empty research files/);
  assert.match(when, /relevant dependencies\/configuration\/environment/);
  assert.match(when, /Research only the gap/);
});
test("agentic-implement step 6 points to preferences, project design system and AGENTS.md", () => {
  const step6 = read("agentic-implement", "SKILL.md").split("## 6. ")[1].split("\n## ")[0];
  assert.match(step6, /\x60references\/preferences\.md\x60/);
  assert.match(step6, /project's design system/);
  assert.match(step6, /\x60AGENTS\.md\x60/);
});
test("agentic-code-review standards lens uses agentic-implement preferences.md", () => {
  const brief = read("agentic-code-review", "assets", "reviewer-brief.template.md");
  const standards = brief.match(/^- \*\*Standards\*\*:[^]*?(?=^- \*\*)/m)?.[0] ?? "";
  assert.ok(standards);
  assert.match(standards, /\x60<agentic-implement>\/references\/preferences\.md\x60/);
  assert.match(brief.split("-->")[0], /<agentic-implement>/);
});

test("agentic-architecture: assessment stops with evidence; design and execution remain scoped", () => {
  const text = read("agentic-architecture", "SKILL.md");
  assert.match(text, /Evidence, priorities and limits are delivered after step 3/);
  assert.match(text, /\*\*Assess stops here\*\*/);
  const proof = section(text, "## 2. ");
  for (const marker of [/references\/assessment\.md/, /\x60file:line\x60/, /deletion test/, /counterfactual reasoning/, /\*\*unmeasured\*\*, never zero/]) assert.match(proof, marker);
  const design = section(text, "## 5. ");
  assert.match(design, /only for material unresolved questions/);
  assert.match(design, /references\/design-it-twice\.md/);
  assert.match(design, /do not re-approve an agreed design/);
  assert.match(section(text, "## 6. "), /Route\/spec\/lanes\/review belong to \x60agentic-feature\x60/);
  assert.match(read("agentic-architecture", "references", "grill.md"), /one dependent question at a time/i);
});
test("agentic-architecture: vocabulary defines the method's terms and principles", () => {
  const vocabulary = read("agentic-architecture", "references", "vocabulary.md");
  for (const term of ["Module", "Interface", "Implementation", "Depth", "Seam", "Adapter", "Port", "Leverage", "Locality", "Deepening", "Friction", "Domain glossary"]) {
    assert.match(vocabulary, new RegExp("^\\*\\*" + term + "\\*\\*", "m"), "missing " + term);
  }
  for (const principle of ["The deletion test.", "The interface is the testing surface.", "One adapter is a hypothetical seam; two are a real seam."]) {
    assert.ok(vocabulary.includes("**" + principle + "**"), "missing " + principle);
  }
});

const VOCABULARY = "<agentic-architecture>/references/vocabulary.md";
export function codebaseDesignWithoutPointer(text) {
  const blocks = text.split(/\n\s*\n/).flatMap((p) => /^\|/m.test(p) ? p.split("\n") : [p]);
  return blocks.filter((block) => block.includes("codebase-design") && !block.includes(VOCABULARY)).map((block) => block.trim().slice(0, 80));
}
test("architecture vocabulary has one source; feature, implementation and project point to it", () => {
  const sites = {
    step3: read("agentic-implement", "SKILL.md").split("## 3. ")[1].split("\n## ")[0],
    seams: read("agentic-implement", "references", "tests.md").split("## Seams")[1].split("\n## ")[0],
    plan: read("agentic-feature", "references", "spec-kit.md").split("**speckit-plan**")[1].split("\n4. ")[0],
    modules: read("agentic-feature", "assets", "light-spec.template.md").split("\n").find((line) => line.startsWith("**Modules touched**")),
    phase3: read("agentic-project", "references", "architecture.md").split("## 4. Deep modules")[1].split("\n## ")[0],
    map: read("agentic-project", "references", "skills-map.md").split("\n").find((line) => line.startsWith("| Designing modules, interfaces, seams |")),
  };
  for (const [site, text] of Object.entries(sites)) assert.ok(text?.includes(VOCABULARY), site + ": missing vocabulary pointer");
  const outside = ["agentic-feature", "agentic-implement", "agentic-project"].flatMap((skill) => markdownIn(skill).flatMap((file) => codebaseDesignWithoutPointer(readFileSync(file, "utf8")).map((block) => path.relative(SKILLS, file) + ": " + block)));
  assert.deepEqual(outside, []);
});
test("codebaseDesignWithoutPointer catches a missing adjacent pointer (control)", () => {
  assert.equal(codebaseDesignWithoutPointer("Use mattpocock-skills:codebase-design.\n\nAnother paragraph.").length, 1);
  assert.deepEqual(codebaseDesignWithoutPointer("Use " + VOCABULARY + "; codebase-design is an alternative."), []);
  assert.equal(codebaseDesignWithoutPointer("| a | codebase-design |\n| b | " + VOCABULARY + " |").length, 1);
});
test("agentic-architecture: conditional history evidence has exact commands and declared bounds", () => {
  const measurements = read("agentic-architecture", "references", "assessment.md");
  assert.ok(measurements.includes("git log --since=<date> --format=%H -- <candidate files> | wc -l"));
  assert.ok(measurements.includes("git log --since=<date> --full-diff --name-only --format= -- <candidate files> | rg . | sort | uniq -c | sort -rn"));
  assert.match(measurements, /Use one declared window/);
  assert.match(measurements, /same window for comparisons/);
  assert.match(measurements, /Without history[^]*Never invent change frequency/);
  assert.match(measurements, /not the sum of per-file counts/);
  assert.match(section(read("agentic-architecture", "SKILL.md"), "## 2. "), /For history-based discovery[^]*references\/assessment\.md/);
});
test("agentic-architecture: actual HTML retains visual QA while text needs no UI tooling", () => {
  const report = read("agentic-architecture", "references", "report.md");
  assert.match(report, /## Optional HTML page/);
  assert.match(report, /<agentic-design>\/references\/review-mode\.md/);
  assert.match(report, /node <agentic-design>\/scripts\/detect-slop\.mjs <report file>/);
  assert.match(report, /375 and 1366 px/);
  assert.match(report, /detector success alone is not visual evidence/);
  assert.match(report, /None of these page-specific tools is required for a text\/diagram assessment/);
});

// Rule guards pin each rule's home and search for literal copies elsewhere.
const allMarkdown = () => folders.flatMap(markdownIn);
export function markersInText(pattern, text, withCard = false) {
  return linesOutsideCard(text, withCard).filter(([line]) => pattern.test(line)).map(([, n]) => n);
}
export function markersOutside(pattern, source) {
  return allMarkdown().filter((file) => path.relative(SKILLS, file) !== source).flatMap((file) => markersInText(pattern, readFileSync(file, "utf8"), hasCard(file)).map((n) => path.relative(SKILLS, file) + ":" + n));
}
test("markersOutside ignores only the first declared generated card", () => {
  const pattern = /Steps not enumerable\?/;
  const text = [
    "Steps not enumerable? (outside, before)", "<!-- card:start — copied from sources -->",
    "## Card", "3. **Steps not enumerable?** (inside)", "<!-- card:end -->", "",
    "Steps not enumerable? (outside, after)",
  ].join("\n");
  assert.deepEqual(markersInText(pattern, text, true), [1, 7]);
  assert.deepEqual(markersInText(pattern, "<!-- card:level-1 -->\nSteps not enumerable?\n<!-- /card:level-1 -->"), [2]);
  assert.deepEqual(markersInText(pattern, text, false), [1, 4, 7]);
  const twoCards = [text, "<!-- card:start — another -->", "Steps not enumerable? (second card)", "<!-- card:end -->"].join("\n");
  assert.deepEqual(markersInText(pattern, twoCards, true), [1, 7, 9]);
  const source = "agentic-implement/references/task-routing.md";
  for (const skill of ["agentic-fix", "agentic-feature"]) assert.doesNotMatch(read(skill, "SKILL.md"), pattern, "the policy decision tree is not duplicated in a resume card");
  assert.deepEqual(markersOutside(pattern, source), []);
  assert.ok(markersOutside(pattern, "").length > 0, "control: marker absent from source");
});
export function cardProblems(relative, text, declared) {
  const lines = text.split("\n");
  const starts = lines.filter((line) => line.startsWith("<!-- card:start")).length;
  const ends = lines.filter((line) => line.trim() === "<!-- card:end -->").length;
  if (declared) return starts === 1 && ends === 1 ? [] : [relative + ": expected one card start and end, got " + starts + "/" + ends];
  return starts || ends ? [relative + ": undeclared card markers"] : [];
}
test("only declared SKILL.md files contain a card, exactly one each", () => {
  assert.deepEqual(WITH_CARD, ["agentic-feature/SKILL.md", "agentic-fix/SKILL.md"]);
  assert.deepEqual(allMarkdown().flatMap((file) => {
    const relative = path.relative(SKILLS, file);
    return cardProblems(relative, readFileSync(file, "utf8"), WITH_CARD.includes(relative));
  }), []);
  const card = "<!-- card:start — x -->\n## Card\n<!-- card:end -->\n";
  assert.ok(cardProblems("agentic-fix/references/x.md", "a\n\n" + card, false).length > 0);
  assert.ok(cardProblems("agentic-fix/SKILL.md", card + "\n" + card, true).length > 0);
  assert.ok(cardProblems("agentic-fix/SKILL.md", "no card\n", true).length > 0);
  assert.deepEqual(cardProblems("agentic-fix/SKILL.md", "a\n\n" + card, true), []);
});

const section = (text, heading) => text.split(heading)[1].split("\n## ")[0].replace(/\s+/g, " ");
test("agentic-implement: route capsule owns short criteria and the four ordered complexity questions", () => {
  const source = "agentic-implement/references/task-routing.md";
  const routing = read("agentic-implement", "references", "task-routing.md").replace(/\s+/g, " ");
  assert.match(routing, /Level measures what remains to decide\/discover, not review risk/);
  assert.match(routing, /Before calling a task complex, close what you can/);
  const questions = ["Unknown cause?", "Design that only shows in the code?", "Steps not enumerable?", "Already failed?"];
  const positions = questions.map((q) => routing.indexOf("**" + q + "**"));
  assert.ok(positions.every((n, i) => n >= 0 && (i === 0 || n > positions[i - 1])));
  assert.match(routing, /stop at the first that leads to \*\*complex\*\*/);
  assert.match(routing, /Passed all four: \*\*well-defined\*\*/);
  assert.match(routing, /New design, delicate logic and multiple areas are not complex when the brief already decides them/);
  assert.match(routing, /sensitive zone affects \*\*review risk\*\*, not this level/);
  assert.match(routing, /The human may force the level/);
  const labels = questions.map((q) => q.slice(0, -1).toLowerCase());
  for (const template of [["agentic-fix", "assets", "fix-brief.template.md"], ["agentic-feature", "assets", "agent-brief.template.md"]]) {
    const line = read(...template).split("\n").find((l) => l.startsWith("level: "));
    assert.ok(line, template.join("/"));
    for (const form of ["well-defined — decisions closed: <which>", "complex — <" + labels.join("|") + ">: <detail>", "<level> — forced by the human: <their words>"]) {
      assert.ok(line.includes(form), form);
      assert.ok(routing.includes(form), "routing lacks " + form);
    }
  }
  assert.deepEqual(markersOutside(/Unknown cause\?|Design that only shows in the code\?|Steps not enumerable\?/, source), []);
});
test("agentic-implement: agent stays with orchestrator's provider; headroom does not switch it", () => {
  const source = "agentic-implement/references/choosing-the-agent.md";
  const agent = section(read("agentic-implement", "references", "choosing-the-agent.md"), "## 3. ");
  assert.match(agent, /Use the orchestrator's agent\. The other is involved only on an explicit human request for that work/);
  assert.match(agent, /does not change the agent: tell the human the remaining headroom and ask/);
  assert.doesNotMatch(agent, /go to the other|more headroom at/);
  assert.match(section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §3 "), /Provider is the orchestrator's; use the other only on explicit human request \(\x60<agentic-implement>\/references\/choosing-the-agent\.md\x60 §3\)/);
  assert.deepEqual(markersOutside(/The other is involved only on an explicit human request/, source), []);
});
test("short execution reads routing criteria without preloading launch/model policy", () => {
  const source = "agentic-implement/references/task-routing.md";
  const route = read("agentic-implement", "references", "task-routing.md").replace(/\s+/g, " ");
  assert.match(route, /one coherent line of work[^]*~6 files and ~300 changed lines/);
  assert.match(route, /sensitive zones, hooks, CI and installers keep their lenses/);
  assert.match(route, /Short tasks need no brief file, plan or lane/);
  assert.match(route, /do not load model\/launch policy/);
  assert.match(route, /writer does not review when an independent lens is required/);
  assert.match(route, /## Who writes The coding model writes code and tests; the stronger model makes the hard decisions/);
  assert.match(route, /\*\*Coding model, or no subagents:\*\* write directly; give a hard decision to an agent on the stronger model/);
  assert.match(route, /\*\*Stronger model:\*\* launch one \x60implementer\x60 for the whole change[^]*short tasks included/);
  assert.match(route, /\*\*Write directly\*\* only a change of about ten lines or fewer, tests aside/);
  assert.match(route, /Corrections go to the same writer\. Its diff is read closely once/);
  assert.match(route, /before dependent work/);
  assert.match(section(read("agentic-fix", "SKILL.md"), "## Step 2"), /task-routing\.md[^]*“Who writes” then decides who codes the fix/);
  assert.match(featureStep(0), /task-routing\.md/);
  assert.match(featureStep(5), /Who codes: \x60<agentic-implement>\/references\/task-routing\.md\x60, “Who writes”/);
  assert.deepEqual(markersOutside(/about ten lines or fewer/, source), [], "the threshold lives in the route capsule only");
  assert.deepEqual(markersOutside(/~6 files and ~300 changed lines/, source), []);
  assert.ok(Buffer.byteLength(read("agentic-implement", "references", "task-routing.md")) <= 3900);
});
test("agentic-design: corrections capture before/after; full matrix only for new screens or redesigns", () => {
  const source = "agentic-design/references/proof.md";
  const capture = section(read("agentic-design", "references", "proof.md"), "## 2. Capture");
  assert.match(capture, /For a correction, one screenshot of the reported screen before and after, in the report's theme and resolution/);
  assert.match(capture, /with and without data only if the correction affects that state/);
  assert.match(capture, /full matrix \(states, resolutions, themes, keyboard\) is only for a new screen or a redesign/);
  assert.match(capture, /\*\*The full matrix\.\*\* Capture populated/);
  assert.match(capture, /rest of §2 also applies to screenshots for a correction/);
  const step3 = section(read("agentic-fix", "references", "writer-steps.md"), "## Step 3");
  assert.match(step3, /visual defect[^]*<agentic-design>\/references\/proof\.md\x60 §2/);
  assert.doesNotMatch(step3, /resolu|\btheme|matrix|empty/i);
  assert.deepEqual(markersOutside(/full matrix/i, source), []);
  assert.ok(markersOutside(/full matrix/i, "").length > 0);
});
test("agentic-code-review: reviewer acceptance-test rule lives in panel §3; other sites point there", () => {
  const lenses = section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §3 ");
  assert.match(lenses, /derive the criterion from intent before reading author tests/);
  assert.match(lenses, /Complete[^.]*independent acceptance evidence/);
  assert.match(lenses, /same reviewer writes and runs it in authorized/);
  assert.match(lenses, /outside the review worktree, against the exact reviewed code/);
  assert.match(lenses, /Production remains read-only/);
  assert.match(lenses, /Standard[^.]*describes the check/);
  assert.match(lenses, /Quick[^.]*has none/);
  const pointer = /panel-and-rounds\.md\x60? §3/;
  const old = /describes or delivers|[Dd]escribe at least one acceptance test|add at least one acceptance test|confirms or adds|delivered outside the repo/;
  const brief = read("agentic-code-review", "assets", "reviewer-brief.template.md");
  const sites = {
    specLens: brief.match(/^- \*\*Spec\*\*[^]*?(?=^- \*\*)/m)?.[0],
    report: read("agentic-code-review", "assets", "report.template.md").match(/^- \*\*Acceptance test\*\*[^]*?(?=^- )/m)?.[0],
    reviewer: read("agentic-project", "references", "methodology.md").split("\n").find((line) => line.startsWith("| Reviewer |")),
    methodTrap: read("agentic-project", "references", "methodology.md").match(/^- \*\*Author tests[^]*?(?=^- \*\*)/m)?.[0],
    featureTrap: read("agentic-feature", "references", "review-and-delivery.md").match(/^2\. \*\*Author test[^]*?(?=^3\. )/m)?.[0],
  };
  for (const [site, text] of Object.entries(sites)) {
    assert.ok(text, "missing " + site);
    assert.match(text.replace(/\s+/g, " "), pointer, site);
    assert.doesNotMatch(text.replace(/\s+/g, " "), old, site);
  }
  assert.doesNotMatch(brief, /delivered outside the repo/);
  const integration = {
    step3: read("agentic-feature", "references", "review-and-delivery.md").match(/^3\. \*\*Reviewer acceptance test[^]*?(?=^4\. )/m)?.[0],
    agents: read("agentic-project", "references", "methodology.md").split("\n").find((line) => line.startsWith("| Agents |")),
  };
  for (const [site, text] of Object.entries(integration)) {
    assert.ok(text, "missing " + site);
    assert.match(text.replace(/\s+/g, " "), /(?:in |for |on )Complete/i, site + ": missing Complete condition");
  }
});
test("agentic-code-review: Standard lenses share one reviewer; risk table and SKILL.md point to panel §3", () => {
  const source = "agentic-code-review/references/panel-and-rounds.md";
  const lenses = section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §3 ");
  assert.match(lenses, /\*\*Standard\*\* groups its required lenses in one fresh-context reviewer/);
  assert.match(lenses, /\*\*Complete\*\* uses two: correctness with security, and spec with standards/);
  assert.match(lenses, /Assign each question to one owner/);
  assert.match(lenses, /Confirmation uses §6; an Important does not by itself justify a third reviewer/);
  const standard = read("agentic-code-review", "references", "risk-levels.md").split("\n").find((line) => line.startsWith("| Standard |"));
  assert.match(standard, /one reviewer \(\x60panel-and-rounds\.md\x60 §3\)/);
  assert.match(read("agentic-code-review", "SKILL.md").replace(/\s+/g, " "), /\x60references\/panel-and-rounds\.md\x60 §2–§4[^]*lens allocation/);
  assert.deepEqual(markersOutside(/groups its required lenses in one fresh-context reviewer/, source), []);
});
test("agentic-code-review: coverage numbers are neither a gate nor findings, only in panel §3", () => {
  const source = "agentic-code-review/references/panel-and-rounds.md";
  const lenses = section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §3 ");
  assert.match(lenses, /No coverage number as gate/i);
  assert.match(lenses, /test failing on base[^.]*assertion integrity[^.]*guard mutations/);
  assert.match(lenses, /Missing coverage numbers are not findings/);
  assert.deepEqual(markersOutside(/coverage number/i, source), []);
  assert.ok(markersOutside(/coverage number/i, "").length > 0);
});
test("lessons follow REVIEW.md; docs/lessons.md is only the default in learning.md", () => {
  const source = "agentic-code-review/references/learning.md";
  const rule = read("agentic-code-review", "references", "learning.md").replace(/\s+/g, " ");
  assert.match(rule, /\*\*Where it lives\.\*\* Where project \x60REVIEW\.md\x60 specifies/);
  assert.match(rule, /without a specification, \x60docs\/lessons\.md\x60/);
  const step8 = section(read("agentic-fix", "SKILL.md"), "## Step 8");
  assert.match(step8, /\x60REVIEW\.md\x60/);
  assert.match(step8, /learning\.md\x60 \(“Where it lives”\)/);
  const allowed = [source, "agentic-code-review/assets/eval-case.template.md", "agentic-code-review/assets/REVIEW.template.md"];
  const fixed = ["agentic-feature", "agentic-fix", "agentic-code-review"].flatMap(markdownIn).filter((file) => !allowed.includes(path.relative(SKILLS, file))).flatMap((file) => readFileSync(file, "utf8").split("\n").flatMap((line, i) => /docs\/lessons\.md/.test(line) ? [path.relative(SKILLS, file) + ":" + (i + 1)] : []));
  assert.deepEqual(fixed, []);
  assert.match(read("agentic-code-review", "assets", "REVIEW.template.md"), /^Lessons and evaluation cases: /m);
  assert.deepEqual(markersOutside(/Where project \x60REVIEW\.md\x60 specifies/, source), []);
});
test("agentic-code-review: reviewer temporaries follow panel §2, without fixed /tmp paths", () => {
  const source = "agentic-code-review/references/panel-and-rounds.md";
  const worktree = section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §2 ");
  assert.match(worktree, /\x60<tmp>\x60 in order: project\/user temporary folder; session scratchpad/);
  assert.match(worktree, /\/var\/folders/);
  const fixed = markdownIn("agentic-code-review").filter((file) => /\$\{TMPDIR:-\/tmp\}\/(review|acceptance)|\/tmp\/acceptance/.test(readFileSync(file, "utf8")));
  assert.deepEqual(fixed.map((file) => path.relative(SKILLS, file)), []);
  assert.match(read("agentic-code-review", "SKILL.md").replace(/\s+/g, " "), /"<tmp>\/review-<topic>-<lens>"[^.]*\x60references\/panel-and-rounds\.md\x60 §2/);
  assert.match(read("agentic-code-review", "assets", "reviewer-brief.template.md"), /<acceptance-tmp>/);
  assert.deepEqual(markersOutside(/\x60<tmp>\x60 in order/, source), []);
});
test("one How to undo field, in the integration commit; agentic-fix points to panel §10", () => {
  const base = allMarkdown().filter((file) => /^agentic-(feature|fix|implement|code-review|design|project|architecture)\//.test(path.relative(SKILLS, file)));
  assert.deepEqual(base.filter((file) => /How to revert|\bRevert:/.test(readFileSync(file, "utf8"))).map((file) => path.relative(SKILLS, file)), []);
  const fix = read("agentic-fix", "SKILL.md");
  assert.doesNotMatch(section(read("agentic-fix", "references", "writer-steps.md"), "## Step 5"), /\x60Risk:\x60/);
  assert.match(section(fix, "## Step 7"), /\x60How to undo:\x60[^]*panel-and-rounds\.md\x60 §10/);
  assert.match(section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §10 "), /other names\/locations, those apply/);
});
test("three scales have one mapping table; reviewer brief labels Review level", () => {
  const source = "agentic-code-review/references/risk-levels.md";
  const scales = section(read("agentic-code-review", "references", "risk-levels.md"), "## Three scales");
  for (const values of ["Quick, Standard, Complete", "short, well-defined, complex", "Quick, Normal, Deep"]) assert.ok(scales.includes(values), values);
  assert.match(scales, /\x60level:\x60 in writer brief/);
  assert.match(scales, /review level always includes “review”/);
  const brief = read("agentic-code-review", "assets", "reviewer-brief.template.md");
  assert.match(brief, /^- Review level: /m);
  assert.doesNotMatch(brief, /^- Level: /m);
  assert.match(read("agentic-implement", "references", "choosing-the-agent.md").split("## 1. ")[0].replace(/\s+/g, " "), /risk-levels\.md\x60, “Three scales”/);
  assert.deepEqual(markersOutside(/Quick, Normal, Deep|map 1:1/, source), []);
});
test("agentic-implement: a job without subagents gets no panels; review is one job per reviewer or not independent", () => {
  const source = "agentic-implement/references/choosing-the-agent.md";
  const launch = section(read("agentic-implement", "references", "choosing-the-agent.md"), "## 4. ");
  assert.match(launch, /\*\*Job without subagents\*\*/);
  assert.match(launch, /never run an orchestrator skill in full \(\x60agentic-feature\x60, the \x60agentic-code-review\x60 panel\)/);
  assert.match(launch, /“In other agents” in \x60<agentic-code-review>\/SKILL\.md\x60/);
  const other = section(read("agentic-code-review", "SKILL.md"), "## In other agents");
  assert.match(other, /job launched without subagents[^]*own job[^]*combining what the level separates[^]*“review not independent”/);
  assert.match(read("agentic-feature", "assets", "agent-brief.template.md").replace(/\s+/g, " "), /Without subagents do not ask for lanes\/panels\/verifiers: agentic-implement choosing-the-agent\.md §4/);
  assert.deepEqual(markersOutside(/\*\*Job without subagents\*\*/, source), []);
});
test("agentic-project: board README owns CLI source and selection; feature points there", () => {
  const source = "agentic-project/assets/board/README.md";
  const readme = read("agentic-project", "assets", "board", "README.md").replace(/\s+/g, " ");
  assert.match(readme, /\*\*Source and copies\.\*\* CLI code has one source: this skill's \x60scrum\.mjs\x60/);
  assert.match(readme, /\*\*Which to run\*\*: whatever[^]*\x60AGENTS\.md\x60 or \x60CLAUDE\.md\x60/);
  const board = section(read("agentic-feature", "SKILL.md"), "## Board");
  assert.match(board, /“Source and copies”[^]*<agentic-project>\/assets\/board\/README\.md/);
  assert.doesNotMatch(board, /The CLI is \x60<repo>\/\.agentic\/board\/scrum\.mjs\x60/);
  assert.deepEqual(markersOutside(/\*\*Source and copies\.\*\*|\*\*Which to run\*\*/, source), []);
});
test("agentic-feature: first Board command runs with both scrum.sh and scrum.mjs", () => {
  const board = section(read("agentic-feature", "SKILL.md"), "## Board");
  const match = /(?:session:|run|[Ff]irst use:) \x60([^\x60]*<cli>[^\x60]*)\x60/.exec(board);
  assert.ok(match, "Board lacks a command with <cli>");
  for (const name of ["scrum.sh", "scrum.mjs"]) {
    const cli = path.join(SKILLS, "agentic-project", "assets", "board", name);
    const [command, ...args] = match[1].split(" ").map((token) => token === "<cli>" ? cli : token);
    const result = spawnSync(command, args, { encoding: "utf8", cwd: ROOT });
    assert.equal(result.status, 0, name + ": " + result.stderr);
    assert.match(result.stdout, /development board/);
  }
});
test("agentic-design shared rules preserve precedence; description separates visuals from behavior and correctness", () => {
  const precedence = section(read("agentic-design", "references", "mode-rules.md"), "## Precedence and scope");
  assert.match(precedence, /owner's explicit request/);
  assert.match(precedence, /scoped exceptions/);
  assert.match(precedence, /Other installed UI skills may supply a missing technique, not replace this method/);
  const description = readFrontmatter(read("agentic-design", "SKILL.md")).fields.description;
  assert.match(description, /project design system/);
  assert.match(description, /agentic-feature/);
  assert.match(description, /agentic-code-review/);
  assert.deepEqual(markersOutside(/Other installed UI skills may supply a missing technique/, "agentic-design/references/mode-rules.md"), []);
});
test("suite audits and slow CI enter through agentic-ci-audit without activating maintenance", () => {
  const modes = section(read("agentic-code-review", "SKILL.md"), "## Two modes");
  const when = section(read("agentic-code-review", "references", "maintenance.md"), "## When");
  assert.doesNotMatch(modes, /finished flags, flaky tests, slow CI/);
  assert.doesNotMatch(when, /“see why CI is slow”/);
  for (const text of [modes, when]) assert.match(text, /agentic-ci-audit/);
  assert.match(modes, /[Oo]nly on an explicit human request in this conversation/);
  const criteria = section(read("agentic-code-review", "references", "maintenance.md"), "## Flaky tests and slow CI");
  assert.match(criteria, /passes N consecutive times/);
  assert.match(criteria, /daily minutes saved/);
});

for (const [id, refusal] of [
  ["glass-across-the-background", /content on a solid surface/],
  ["home-with-kpi-cards", /does not build the card mosaic|without spaced overlines/],
]) {
  test(`agentic-design: case ${id} respects explicit-request precedence`, () => {
    const cases = JSON.parse(read("agentic-design", "evals", "cases.json")).cases;
    const example = cases.find((c) => c.id === id);
    assert.ok(example, id);
    const oracle = example.observe.join("; ");
    assert.doesNotMatch(oracle, refusal, "oracle requires contradicting the explicit choice");
    assert.match(oracle, /explicit request.*§1/);
    assert.match(oracle, /cost.*once.*records/);
    assert.match(oracle, /exception.*scope/);
  });
}

test("board: optional module preserves single publisher and CLI-only worker writes", () => {
  assert.doesNotMatch(read("agentic-project", "assets", "board", "board.html"), /each Claude agent sends/);
  for (const text of [
    read("agentic-project", "references", "phase-7.md"),
    read("agentic-project", "references", "board.md"),
  ]) {
    assert.match(text, /[Oo]nly the orchestrator/);
    assert.match(text, /[Ss]ubagents[^.]*jobs[^.]*only through the CLI|subagents[^.]*jobs use CLI only/);
    assert.match(text, /30 min/);
  }
  assert.match(read("agentic-project", "assets", "AGENTS.template.md"), /Optional board:[^]*only the orchestrator publishes/);
});
test("agentic-design reads anti-slop by mode; reviewer receives only its brief and lens context", () => {
  const router = read("agentic-design", "SKILL.md");
  assert.match(router, /Do not load every\s+reference or other modes/);
  const build = read("agentic-design", "references", "build-mode.md");
  assert.match(build, /ui-without-slop\.md\x60 §3 and §5/);
  const review = read("agentic-design", "references", "review-mode.md");
  assert.match(review, /ui-without-slop\.md\x60 §5/);
  assert.match(review, /Do not load build or variants workflows/);
  assert.match(read("agentic-implement", "SKILL.md"), /<agentic-design>\/references\/build-mode\.md/);
  assert.match(section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §4 "), /\x60SKILL\.md\x60 is the orchestrator process/);
  assert.match(read("agentic-code-review", "assets", "reviewer-brief.template.md").replace(/\s+/g, " "), /review \x60SKILL\.md\x60 is for orchestrator \(/);
  assert.deepEqual(markersOutside(/\x60SKILL\.md\x60 is the orchestrator process/, "agentic-code-review/references/panel-and-rounds.md"), []);
});
test("agentic-implement owns the refactor recipe; deepening removes old tests only after equivalent behavior is proved", () => {
  const source = "agentic-implement/references/tests.md";
  const tests = read("agentic-implement", "references", "tests.md");
  const recipe = section(tests, "## Refactor: pin, change, prove equal");
  assert.match(recipe, /\*\*Pin\.\*\*[^]*characterization[^]*differential/);
  assert.match(recipe, /can fail/);
  assert.match(recipe, /\*\*Prove equal\.\*\*[^]*base and HEAD/);
  assert.match(recipe, /\x60blocked: <the difference>\x60/);
  assert.doesNotMatch(tests, /^- Refactor stays outside the cycle: it belongs to review\.$/m);
  assert.match(section(read("agentic-implement", "SKILL.md"), "## 3. "), /“Refactor” in \x60references\/tests\.md\x60/);
  assert.match(read("agentic-architecture", "references", "deepening.md").replace(/\s+/g, " "), /only after behavior is pinned down and proven unchanged[^]*<agentic-implement>\/references\/tests\.md\x60, “Refactor”/);
  assert.match(read("agentic-feature", "assets", "agent-brief.template.md").replace(/\s+/g, " "), /Refactor Red test on base column: behavior-pinning command/);
  assert.deepEqual(markersOutside(/\*\*Prove equal\.\*\*|pin, change, prove equal/i, source), []);
});
test("agentic-implement: second failure at the same gate stops a third identical attempt and challenges the premise", () => {
  const step5 = section(read("agentic-implement", "SKILL.md"), "## 5. ");
  assert.match(step5, /\*\*Two failures at the same gate\.\*\*/);
  assert.match(step5, /do not try a third with the same idea/);
  assert.match(step5, /A new fitting approach may\s+proceed; if none or it also fails, return/);
  assert.match(step5, /\x60blocked: premise <the sentence> — <what you saw>\x60/);
  assert.match(read("agentic-implement", "references", "task-routing.md").replace(/\s+/g, " "), /\*\*Already failed\?\*\*[^]*premise the agent returned/);
  assert.deepEqual(markersOutside(/Two failures at the same gate|do not try a third with/, "agentic-implement/SKILL.md"), []);
});
test("agentic-implement: spec-conflict requires evidence for code, spec and test hypotheses; fix points there", () => {
  const step5 = section(read("agentic-implement", "SKILL.md"), "## 5. ");
  assert.match(step5, /\*\*Code, spec or test\.\*\*/);
  assert.match(step5, /Before returning \x60spec-conflict\x60, write all three hypotheses, each with evidence/);
  assert.match(step5, /Do not change the spec or project tests[^]*to make green/);
  assert.match(section(read("agentic-implement", "SKILL.md"), "## 8. "), /“Code, spec or test”, step 5/);
  assert.match(read("agentic-fix", "references", "diagnosis.md").replace(/\s+/g, " "), /“Code, spec or test”[^]*step 5 of \x60<agentic-implement>\/SKILL\.md\x60/);
  assert.deepEqual(markersOutside(/write all three hypotheses/, "agentic-implement/SKILL.md"), []);
});
test("agentic-code-review: correctness searches added diff lines for silenced checks; brief points to panel §3", () => {
  const source = "agentic-code-review/references/panel-and-rounds.md";
  const lenses = section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §3 ");
  assert.match(lenses, /\*\*Silence the verifier\*\* \(correctness lens\)/);
  assert.match(lenses, /Missing reasons[^.]*Important in production code/);
  const correctness = read("agentic-code-review", "assets", "reviewer-brief.template.md").match(/^- \*\*Correctness\*\*[^]*?(?=^- \*\*)/m)[0].replace(/\s+/g, " ");
  assert.match(correctness, /“Silence the verifier”[^]*<agentic-code-review>\/references\/panel-and-rounds\.md\x60 §3/);
  assert.deepEqual(markersOutside(/@ts-ignore|Silence the verifier\*\*/, source), []);
  const pattern = /grep -nE '([^']+)'/.exec(lenses)?.[1];
  assert.ok(pattern);
  const result = spawnSync("grep", ["-nE", pattern], { encoding: "utf8", input: ["+const a = b as any;", "+const c = d as anyThing;", "+// @ts-ignore", "-// @ts-expect-error removed", "+x = 1  # type: ignore", "+// eslint-disable-next-line no-x -- reason", "+ok = 1"].join("\n") });
  assert.equal(result.error, undefined, "grep missing");
  assert.deepEqual(result.stdout.trim().split("\n").map((line) => line.split(":")[0]), ["1", "3", "5", "6"]);
});
test("agentic-feature: mechanical batch uses a script and approved playbook; maintenance owns class review", () => {
  const launch = section(read("agentic-feature", "references", "implementation.md"), "## 4. Execute or launch");
  assert.match(launch, /\*\*Mechanical batch\*\*[^]*one script, not N lanes/);
  assert.match(launch, /human approves playbook before batch/);
  assert.match(launch, /reproduces manual unit byte-for-byte/);
  assert.match(launch, /sensitive zones[^]*playbook does not replace diff review/);
  const byClass = section(read("agentic-code-review", "references", "maintenance.md"), "## Mechanical batch: review by class");
  assert.match(byClass, /reviewed by class rather than file by file/);
  assert.match(byClass, /correctness, minimality, file's style, maintainability/);
  assert.match(byClass, /One wrong instance fails the whole class/);
  assert.match(read("agentic-code-review", "SKILL.md").replace(/\s+/g, " "), /by class \(\x60references\/maintenance\.md\x60, “Mechanical batch”\)/);
  assert.match(read("agentic-feature", "assets", "batch.template.md"), /^## Playbook \(mechanical batch only\)/m);
  assert.deepEqual(markersOutside(/one script, not N lanes|reproduces manual unit byte-for-byte/, "agentic-feature/references/implementation.md"), []);
  assert.deepEqual(markersOutside(/reviewed by class rather than file by file/, "agentic-code-review/references/maintenance.md"), []);
});
test("agentic-feature: batch approval remains explicit without a mandatory duplicate circuit table", () => {
  assert.match(featureStep(5), /Mechanical batches need an approved playbook/);
  assert.match(featureStep(5), /\x60references\/implementation\.md\x60 §4/);
  assert.match(featureStep(5), /existing approval counts/);
  assert.deepEqual(markersOutside(/human approves playbook/, "agentic-feature/references/implementation.md"), []);
});


// Entry budgets include resume cards and conditional reference pointers.
for (const [skill, bytes] of [["feature", 9500], ["code-review", 8500], ["project", 7000], ["explain", 6000], ["design", 5500], ["fix", 6500], ["architecture", 7300], ["implement", 7000]]) {
  test(`agentic-${skill}: bounded entrypoint, with conditional deeper references`, () => {
    const text = read(`agentic-${skill}`, "SKILL.md");
    assert.ok(Buffer.byteLength(text) <= bytes, `${Buffer.byteLength(text)} > ${bytes} bytes`);
    assert.doesNotMatch(text, /read (?:all|every) references? (?:in full|before starting)/i);
  });
}

test("feature short route is selected before heavier artifacts and retains risk escalation", () => {
  const text = read("agentic-feature", "SKILL.md");
  const triage = text.indexOf("## Step 0:");
  const short = text.indexOf("### Short route:");
  const reading = text.indexOf("## Step 1:");
  assert.ok(triage > 0 && triage < short && short < reading);
  assert.match(featureStep(0).replace(/\s+/g, " "), /before Reading, external research, grill or Spec Kit/);
  assert.match(featureStep(0), /no Complete criterion/);
  for (const criterion of ["schema/data migration", "auth/session/isolation", "money", "personal", "external integration", "public contract", "risk: high"]) {
    assert.ok(featureStep(0).includes(criterion), criterion);
  }
  assert.match(featureStep(0), /sensitive-zone\s+lenses or hook\/CI\/installer/);
  assert.match(featureStep(0), /before dependent code/);
  assert.match(featureStep(1), /0–3 evidence-based suggestions/);
  assert.doesNotMatch(featureStep(1), /at least [1-9] suggestions|minimum of [1-9] suggestions/);
});

test("project minimal bootstrap does not demand unrelated modules or universal runtime", () => {
  const skill = read("agentic-project", "SKILL.md");
  const minimal = read("agentic-project", "references", "minimal-bootstrap.md");
  assert.match(skill, /Default to \*\*minimal bootstrap\*\*/);
  assert.match(skill, /Unselected modules are out of scope/);
  assert.match(skill, /Read only selected phase references/);
  assert.match(minimal, /does not\s+need Node merely because optional board\/prepare scripts use it/);
  assert.match(minimal, /Do not add \x60REVIEW\.md\x60, a glossary, ADRs/);
  assert.match(skill, /only if implementation was already requested/);
});

test("explain answers short questions in text and builds interactive pages on the spot, without a fixed template", () => {
  const skill = read("agentic-explain", "SKILL.md");
  assert.match(skill, /Short answers use\s+\*\*text plus diagrams\*\*/);
  assert.match(skill, /Build an \*\*interactive page\*\* \(`references\/interactive-pages\.md`\) when state\s+changes over steps/);
  assert.match(skill, /designs and writes it for this question, with no fixed template/);
  assert.match(skill, /Run it and record the trace when the code can run\*\*; otherwise mark it\s+reasoned/);
  const pages = read("agentic-explain", "references", "interactive-pages.md");
  assert.match(pages, /there is\s+no template, schema or generator to fill/);
  assert.match(pages, /label the page \*\*reasoned trace, not executed\*\*/);
  assert.match(pages, /No network at runtime/);
  assert.match(pages, /`textContent`, never `innerHTML`/);
  assert.match(pages, /Without a browser, say the page was \*\*not seen\*\*/);
  assert.match(skill, /text explanation is a complete/);
  assert.match(skill, /Explain\/walkthrough need no quiz/);
  assert.match(skill, /no packager, Node install, browser run or UI\s+detector when no page was generated/);
  assert.match(skill, /Actual page[^]*page-production\.md[^]*interaction-security\.md/);
  const page = read("agentic-explain", "references", "page-production.md");
  assert.match(page, /sandbox="allow-scripts".*without.*allow-same-origin/);
  assert.match(page, /opaque origin/);
  assert.match(page, /Without a browser[^]*not seen/);
  assert.match(skill, /learning not measured/);
  assert.match(skill, /suggesting that next step does not authorize starting it/);
});

test("every post-review exception is preceded by risk classification, within bounded rounds", () => {
  const panel = section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §9 ");
  assert.ok(panel.indexOf("Classify every post-review diff first") < panel.indexOf("Commits after reviewed SHA"));
  assert.match(panel, /Before considering any exception[^]*metadata[^]*unchanged acceptance-test file[^]*rebase\/conflict change/);
  assert.match(panel, /only newly required lenses/);
  assert.match(panel, /exception cannot waive this review/);
  assert.match(panel, /exceed either[^]*go to the human/);
  assert.match(panel, /1 requested Quick, 1 Standard, 2 Complete/);
  assert.match(panel, /every.*range-diff line is an equal pair/);
  assert.match(panel, /every branch merge has empty remerge-diff/);
  assert.match(panel, /empty range[^]*does not[^]*count as review/);
});

test("reuse requires exact state, command and relevant inputs; integration still has proof", () => {
  const proof = read("agentic-implement", "references", "evidence.md").replace(/\s+/g, " ");
  for (const value of ["full commit SHA and tree", "command", "dependencies", "configuration", "environment", "external state", "test counts/skips"]) assert.ok(proof.includes(value), value);
  assert.match(proof, /Rerun affected checks when any relevant input changes/);
  assert.match(proof, /exact input tree is demonstrably identical/);
  assert.match(proof, /Integration and rebase are validation boundaries/);
  assert.match(proof, /Project-required integration\/CI gates still apply/);
  assert.match(proof, /unsupported.*all green.*does not qualify/);
  for (const [skill, file] of [["agentic-feature", "SKILL.md"], ["agentic-fix", "SKILL.md"], ["agentic-code-review", "SKILL.md"]]) assert.match(read(skill, file), /references\/evidence\.md/);
});

test("proof selection keeps behavioral red, refactor equivalence and relevant non-behavior checks distinct", () => {
  const step3 = section(read("agentic-implement", "SKILL.md"), "## 3. ");
  assert.match(step3, /New behavior or a bug fix needs a red test at the public seam/);
  assert.match(step3, /behavior-preserving refactor uses “Refactor”/);
  assert.match(step3, /configuration with no new runtime behavior uses the relevant existing lint\/schema\/render/);
  assert.match(step3, /do not invent a mirror test/);
  assert.match(step3, /Project gates still apply; hooks, CI and installers keep their risk classification/);
  assert.match(section(read("agentic-implement", "SKILL.md"), "## 5. "), /Run the selected proof and relevant area\/type checks/);
});

test("active host resolver governs project skills and rejects stale cross-host fallbacks", () => {
  const host = read("agentic-project", "references", "host-compatibility.md").replace(/\s+/g, " ");
  assert.match(host, /invalid explicit selection is an error/);
  assert.match(host, /Do not mix a copy from another host/);
  assert.match(host, /Never pick a cache entry with/);
  assert.match(host, /Try an authorized action in its intended directory/);
  const spec = read("agentic-feature", "references", "spec-kit.md").replace(/\s+/g, " ");
  assert.match(spec, /active-host integration through/);
  assert.match(spec, /Never prefer a stale other-host copy/);
  assert.match(spec, /Do not install another host's integration automatically/);
});


test("review attribution remains discoverable without loading method history by default", () => {
  assert.match(read("agentic-code-review", "SKILL.md"), /references\/origin\.md/);
  const origin = read("agentic-code-review", "references", "origin.md");
  for (const source of ["claude.dev/blog/solving-code-review", "developers.openai.com/blog/maintaining-software", "commandline.microsoft.com/agentic-software-engineering", "57a8bdd28"]) assert.ok(origin.includes(source), source);
});
test("agentic-code-review: corrections climb the ladder to structure before prose", () => {
  const text = read("agentic-code-review", "references", "encode-corrections.md").replace(/\s+/g, " ");
  assert.match(text, /Remove it with architecture[^]*with types[^]*error names the fix[^]*behavior test[^]*Write prose last/);
  assert.match(text, /Prove it fails on a real past mistake/);
  assert.match(text, /fail only on new occurrences/);
  assert.match(text, /\| Rule \| Enforced by \|/);
  assert.match(read("agentic-code-review", "references", "learning.md"), /encode-corrections\.md/);
  assert.match(read("agentic-project", "references", "agents-md.md"), /<agentic-code-review>\/references\/encode-corrections\.md/);
  assert.match(read("agentic-implement", "references", "preferences.md"), /<agentic-code-review>\/references\/encode-corrections\.md/);
});
test("agentic-implement: workaround comments are replaced by fixes or checks", () => {
  const code = section(read("agentic-implement", "references", "preferences.md"), "## Code").replace(/\s+/g, " ");
  assert.match(code, /Do not add a comment that explains, justifies or apologizes for a workaround/);
  assert.match(code, /constraint comment[^]*becomes the cheapest check in scope/);
  assert.match(code, /Respect the project's existing comment and documentation conventions/);
});
test("agentic-architecture: a designed boundary names the check that rejects the wrong import", () => {
  const deep = section(read("agentic-architecture", "references", "deepening.md"), "## Enforce the boundary");
  assert.match(deep, /name the check that rejects the wrong import/);
  assert.match(deep, /Prove it red on one wrong import/);
  assert.match(deep, /Migrate callers, then delete the legacy interface/);
  assert.match(read("agentic-architecture", "SKILL.md").replace(/\s+/g, " "), /seam\/adapters, boundary check and test strategy/);
  assert.match(read("agentic-project", "references", "architecture.md"), /Enforced boundaries/);
});
test("verify skill has a doctor, reusable helpers and evidence that survives teardown", () => {
  const ref = read("agentic-project", "references", "verify-skill.md").replace(/\s+/g, " ");
  assert.match(ref, /\*\*Doctor\.\*\* One read-only check/);
  assert.match(ref, /small executable helpers in the skill's folder/);
  assert.match(ref, /Teardown keeps the evidence/);
  const tpl = read("agentic-project", "assets", "verify-skill.template.md");
  assert.match(tpl, /## Doctor/);
  assert.match(tpl, /The evidence folder survives teardown/);
});
test("agentic-code-review: revert rate is counted and an unattended loop needs foundations first", () => {
  const learning = read("agentic-code-review", "references", "learning.md").replace(/\s+/g, " ");
  assert.match(learning, /\*\*Revert rate\.\*\* Integrated changes reverted within 30 days/);
  assert.match(learning, /under ~50 integrated changes report the counts without a rate/);
  const loop = section(read("agentic-code-review", "references", "learning.md"), "## Before an unattended loop");
  assert.match(loop, /green 3 times in a row/);
  assert.match(loop, /the loop has a stop/);
  assert.match(loop, /remains the user's decision/);
});
test("measured claims: one reference owns the checks and the siblings point to it", () => {
  const text = read("agentic-implement", "references", "measurement.md").replace(/\s+/g, " ");
  assert.match(text, /What limits it\?[^]*run the way it ships[^]*physically possible[^]*Did it fail\?[^]*Does it repeat\?[^]*Does it matter\?[^]*Did the work happen\?/);
  assert.match(text, /One change, one measurement, keep or revert in full/);
  assert.match(text, /The verdict is \*\*inconclusive\*\*/);
  assert.match(read("agentic-implement", "SKILL.md"), /references\/measurement\.md/);
  assert.match(read("agentic-fix", "references", "diagnosis.md"), /<agentic-implement>\/references\/measurement\.md/);
  assert.match(read("agentic-analysis-optimization", "SKILL.md"), /<agentic-implement>\/references\/measurement\.md/);
  assert.match(read("agentic-ci-audit", "SKILL.md"), /<agentic-implement>\/references\/measurement\.md/);
  const proof = section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §7 ").replace(/\s+/g, " ");
  assert.match(proof, /A number the change claims[^]*the claim is unproven[^]*Unproven is not “false”/);
});
test("agentic-code-review: the safety fact is proven by rung without adding a reviewer", () => {
  const ref = read("agentic-code-review", "references", "blast-radius.md").replace(/\s+/g, " ");
  assert.match(ref, /\*\*stated\*\*[^]*\*\*read\*\*[^]*\*\*traced\*\*[^]*\*\*ran\*\*[^]*\*\*reproduced\*\*/);
  assert.match(ref, /adds no reviewer, round or call/);
  assert.match(ref, /nothing installed/);
  const lenses = section(read("agentic-code-review", "references", "panel-and-rounds.md"), "## §3 ").replace(/\s+/g, " ");
  assert.match(lenses, /\*\*Safety fact\*\*[^]*blast-radius\.md[^]*an unproven fact is never reported as safe/);
  assert.match(read("agentic-code-review", "assets", "report.template.md"), /^Safe because: /m);
  assert.match(read("agentic-code-review", "assets", "reviewer-brief.template.md"), /“Safety fact”/);
  assert.match(read("agentic-code-review", "SKILL.md"), /references\/blast-radius\.md/);
});
test("pruning tests needs a request and proof per deletion, and has one home", () => {
  const ref = read("agentic-implement", "references", "pruning-tests.md").replace(/\s+/g, " ");
  assert.match(ref, /Only on an explicit human request/);
  assert.match(ref, /Deleting a test is not a way to turn a task green/);
  assert.match(ref, /\*\*The past\*\*[^]*\*\*Nothing\*\*[^]*\*\*The implementation\*\*[^]*\*\*Another test's behavior\*\*/);
  assert.match(ref, /A deletion without proof is a silenced check/);
  assert.match(ref, /Deliberately redundant coverage is kept/);
  assert.ok(!existsSync(path.join(SKILLS, "agentic-ci-audit", "references", "pruning-tests.md")), "ci-audit keeps only upstream-derived files");
  assert.match(read("agentic-ci-audit", "SKILL.md"), /<agentic-implement>\/references\/pruning-tests\.md/);
  assert.match(readFrontmatter(read("agentic-ci-audit", "SKILL.md")).fields.description, /prunes tests that guard no behavior/);
  const bad = section(read("agentic-implement", "references", "tests.md"), "## Bad tests").replace(/\s+/g, " ");
  assert.match(bad, /\*\*Cannot fail\*\*[^]*\*\*Guards the past\*\*[^]*\*\*Copy\*\*[^]*\*\*Production code for the test\*\*/);
  assert.match(bad, /Never delete a test to turn the current task green/);
  assert.match(read("agentic-code-review", "references", "maintenance.md").replace(/\s+/g, " "), /pruning tests that guard no behavior, enter through \x60agentic-ci-audit\x60/);
});
test("agentic-architecture: special cases inside a candidate count as one finding", () => {
  const text = read("agentic-architecture", "references", "assessment.md").replace(/\s+/g, " ");
  assert.match(text, /\*\*Special cases:\*\*[^]*a requirement the design never accounted for[^]*not a patch per case/);
});
test("long work keeps one append-only decision trail; short work keeps none", () => {
  const ref = read("agentic-feature", "references", "decision-trail.md").replace(/\s+/g, " ");
  assert.match(ref, /A short task or one direct lane does not keep a trail/);
  assert.match(ref, /\*\*Append only\.\*\*/);
  assert.match(ref, /\*\*The orchestrator owns the file\.\*\*/);
  assert.match(ref, /do not keep two/);
  assert.match(ref, /does not count as review/);
  assert.match(read("agentic-feature", "references", "implementation.md"), /references\/decision-trail\.md/);
  assert.match(read("agentic-code-review", "references", "learning.md"), /<agentic-feature>\/references\/decision-trail\.md/);
});
test("writing habits and design defaults never override formats, scope or review rules", () => {
  const writing = read("agentic-implement", "references", "writing.md").replace(/\s+/g, " ");
  assert.match(writing, /never override a format a template or the project defines/);
  assert.match(writing, /A reviewer does not raise them as findings/);
  const defaults = read("agentic-implement", "references", "design-defaults.md").replace(/\s+/g, " ");
  assert.match(defaults, /none of them is a reason to widen the diff/);
  assert.match(defaults, /the brief and project rules, then the surrounding code's established pattern, then these defaults/);
  const prefs = read("agentic-implement", "references", "preferences.md");
  assert.match(prefs, /design-defaults\.md/);
  assert.match(prefs, /writing\.md/);
  const origin = read("agentic-implement", "references", "origin.md");
  for (const source of ["93b916d4a1e806507e22f4716b352fa91f2b227e", "d5b68dace378219890d821adb3685538e2c69b04", "Lauren Tan", "Maze"]) assert.ok(origin.includes(source), source);
});
test("small pstack additions: refuted hypotheses are reverted, probes settle forks, verify has an upkeep pass", () => {
  assert.match(read("agentic-fix", "references", "diagnosis.md").replace(/\s+/g, " "), /every change made for a hypothesis that was refuted is reverted/);
  assert.match(read("agentic-feature", "references", "questions.md").replace(/\s+/g, " "), /A fork a run can settle[^]*The probe never integrates/);
  const upkeep = section(read("agentic-project", "references", "verify-skill.md"), "## Upkeep pass").replace(/\s+/g, " ");
  assert.match(upkeep, /\*\*clean\*\*[^]*\*\*changed\*\*[^]*\*\*blocked\*\*/);
  assert.match(upkeep, /never reword the map to hide it/);
  assert.match(read("agentic-code-review", "references", "learning.md").replace(/\s+/g, " "), /neither is told a comparison is happening/);
});
test("superpowers additions keep their limits: one boundary check, no pre-graded briefs, outside feedback verified", () => {
  const flat = (...parts) => read(...parts).replace(/\s+/g, " ");
  const tests = flat("agentic-implement", "references", "tests.md");
  assert.match(section(read("agentic-implement", "references", "tests.md"), "## Bad tests"), /\*\*Change detector\*\*[^]*are behavior, and pinning them is right/);
  assert.match(tests, /\*\*Wait for the condition, not a duration\.\*\*[^]*\*\*Find the polluter\.\*\*/);
  assert.match(tests, /\*\*Mutation check\*\* before handing back[^]*name the gap in the handoff/);
  assert.match(flat("agentic-implement", "references", "pruning-tests.md"), /a change detector, \x60tests\.md\x60/);
  const defaults = flat("agentic-implement", "references", "design-defaults.md");
  assert.match(defaults, /Inside, pass the parsed type and do not re-check it/);
  assert.match(defaults, /checks its own precondition again right before the effect[^]*the caller that passed the bad value still gets fixed/);
  const diagnosis = flat("agentic-fix", "references", "diagnosis.md");
  assert.match(diagnosis, /a working twin[^]*List every difference/);
  assert.match(diagnosis, /\*\*Trace the bad value back\.\*\*/);
  assert.match(diagnosis, /never its value/);
  assert.match(diagnosis, /the cause is structural \(step 4 in \x60references\/writer-steps\.md\x60\)/);
  const panel = read("agentic-code-review", "references", "panel-and-rounds.md");
  assert.match(section(panel, "## §4 "), /never grades or excuses a specific issue in advance[^]*only closed findings with their §8 response, the approved direction/);
  assert.match(section(panel, "## §7 "), /neither the spec's silence about the input nor the author's stated reason lowers it/);
  const outside = section(panel, "## §8 ");
  assert.match(outside, /\*\*Feedback from outside the panel\*\*[^]*not findings yet[^]*the fixes are a new diff under §9/);
  assert.match(outside, /Posting outside the repository needs the human's authorization/);
  assert.match(flat("agentic-code-review", "SKILL.md"), /per panel §8, which also covers PR and bot comments/);
  assert.match(flat("agentic-code-review", "references", "encode-corrections.md"), /## When the rung is prose[^]*Write a real exception as its own condition/);
  assert.match(flat("agentic-feature", "assets", "light-spec.template.md"), /Silence is no permission to fail/);
  assert.match(flat("agentic-feature", "references", "decision-trail.md"), /also what it costs if wrong[^]*trust the trail and \x60git log\x60 over your recollection/);
  for (const skill of ["agentic-implement", "agentic-fix", "agentic-code-review"]) {
    const origin = read(skill, "references", "origin.md");
    for (const source of ["22f0b463e7a5e579904dd6211a520321035526f7", "Jesse Vincent"]) assert.ok(origin.includes(source), `${skill}: ${source}`);
  }
});
test("every delivered change carries a change page, unasked; the brief extends it instead of duplicating it", () => {
  const flat = (...parts) => read(...parts).replace(/\s+/g, " ");
  const page = flat("agentic-implement", "references", "change-page.md");
  assert.match(page, /\*\*without being asked\*\*/);
  assert.match(page, /A small change gets a small page, not no page/);
  assert.match(page, /\*\*Skip only\*\*[^]*No change page: <reason>/);
  assert.match(page, /Delegated writers, reviewers and jobs that report to another agent do not build one/);
  assert.match(page, /never from the plan[^]*Never fake a capture[^]*No secrets or personal data/);
  assert.match(page, /no template or generator/);
  assert.match(page, /does not count as review or proof, and never holds up a delivery/);
  // Loaded at the start of every route, so the "before" is kept while it still exists.
  const routing = read("agentic-implement", "references", "task-routing.md");
  assert.ok(routing.indexOf("## Every change ends with a change page") < routing.indexOf("## Short first"));
  assert.match(section(routing, "## Every change ends with a change page"), /\*\*unasked\*\*[^]*before the first edit/);
  for (const skill of ["agentic-feature", "agentic-fix", "agentic-implement"]) assert.match(read(skill, "SKILL.md"), /references\/task-routing\.md/, skill);
  const delivery = read("agentic-feature", "references", "review-and-delivery.md");
  assert.match(delivery, /\*\*Change page\*\*, always and unasked[^]*before asking for merge approval/);
  assert.match(delivery, /```\nSee it: <change page link/);
  for (const file of [
    ["agentic-feature", "references", "review-and-delivery.md"],
    ["agentic-design", "references", "mode-rules.md"],
    ["agentic-project", "SKILL.md"],
    ["agentic-project", "references", "artifacts.md"],
    ["agentic-ci-audit", "SKILL.md"],
    ["agentic-analysis-optimization", "SKILL.md"],
    ["agentic-code-review", "references", "review-brief.md"],
  ]) assert.match(read(...file), /<agentic-implement>\/references\/change-page\.md/, file.join("/"));
  assert.match(flat("agentic-code-review", "references", "review-brief.md"), /Extend \*\*that same page\*\*/);
});
test("code graph stays optional, offline by default and verified at the source; skills point to it", () => {
  const graph = read("agentic-implement", "references", "code-graph.md").replace(/\s+/g, " ");
  assert.match(graph, /never the default and never a requirement/);
  assert.match(graph, /stop using it for the task/);
  assert.match(graph, /Install only with their OK/);
  assert.match(graph, /graphify update <repo>`\. It runs locally with no model calls and no network/);
  assert.match(graph, /\.git\/info\/exclude/);
  assert.match(graph, /without `--code-only`[^.]*unless the human agrees/);
  assert.match(graph, /Do not run `graphify install`[^.]*`graphify hook install` as part of a task/);
  assert.match(graph, /Read the cited range before any claim/);
  assert.match(graph, /Absence proves nothing/);
  for (const [skill, ...file] of [
    ["agentic-architecture", "references", "assessment.md"],
    ["agentic-code-review", "references", "blast-radius.md"],
    ["agentic-project", "references", "minimal-bootstrap.md"],
  ]) assert.match(read(skill, ...file), /<agentic-implement>\/references\/code-graph\.md/, skill);
});
test("pdd-kit additions: a rule is checked before it is trusted, a mock stays an assumption, no prover required", () => {
  const flat = (...parts) => read(...parts).replace(/\s+/g, " ");
  const tests = read("agentic-implement", "references", "tests.md");
  const property = section(tests, "## Property tests").replace(/\s+/g, " ");
  assert.match(property, /\*\*Check the rule before trusting it\.\*\*[^]*refuses every refund/);
  assert.match(property, /Tied to the input\?[^]*Both sides\?[^]*What stays the same\?[^]*The callers' inputs\?/);
  assert.match(property, /deliberately wrong versions[^]*A property test still needs a red/);
  assert.match(property, /\*\*When the bug is an order of events\*\*[^]*its own step/);
  assert.doesNotMatch(property, /Lean|Verus|LemmaScript|TLA/, "provers stay out of the default route");
  assert.match(section(tests, "## Mocks").replace(/\s+/g, " "), /a claim about the outside system[^]*assumed in the handoff/);
  assert.match(flat("agentic-feature", "references", "review-and-delivery.md"), /A connected caller can still pass the wrong value/);
  assert.match(flat("agentic-feature", "assets", "light-spec.template.md"), /Pair each refusal with the nearest case that must succeed/);
  assert.match(flat("agentic-feature", "references", "questions.md"), /run the same concrete case through every option/);
  assert.match(flat("agentic-project", "references", "guardrails.md"), /"the required run started and passed", not "nothing failed"/);
  assert.ok(read("agentic-implement", "references", "origin.md").includes("d62d673ed8e1117fd4f76e02dd7dfb96e3ac953f"));
});
