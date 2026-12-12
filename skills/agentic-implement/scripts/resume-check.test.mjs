import assert from "node:assert/strict";
import { test } from "node:test";
import { assessResume, fingerprintInputs } from "./resume-check.mjs";

const TREE = "a".repeat(40);
const inputs = [
  { path: "package-lock.json", sha256: "1".repeat(64) },
  { path: "src/checkout.js", sha256: "2".repeat(64) },
];
const packet = () => ({
  schemaVersion: 1,
  session: { provider: "claude" }, environment: "node22",
  treeSha: TREE,
  inputs,
  decisions: [{
    ts: "2026-12-12T10:00:00Z", phase: "lane", decision: "keep the adapter boundary",
    why: "it is the smallest reversible seam", evidence: "abc123", result: "tests green",
  }],
  evidence: [{
    id: "unit", status: "pass", treeSha: TREE,
    inputFingerprint: fingerprintInputs(inputs), command: "node --test tests/checkout.test.mjs",
  }],
  review: { limit: 3, used: 1 },
});

test("resume packets carry decisions across Claude and Codex while preserving proof and budget", () => {
  const result = assessResume(packet(), {
    provider: "codex", treeSha: TREE, inputs, requestedReviewCalls: 1, environment: "node22", commands: { unit: packet().evidence[0].command },
  });
  assert.equal(result.status, "resume");
  assert.equal(result.crossHost, true);
  assert.deepEqual(result.decisions, packet().decisions);
  assert.equal(result.proof.status, "reusable");
  assert.deepEqual(result.review, { limit: 3, used: 1, requested: 1, remaining: 1, allowed: true });
});

test("changing a lockfile invalidates evidence instead of granting blanket acceptance", () => {
  const changed = inputs.map((input) => input.path === "package-lock.json"
    ? { ...input, sha256: "3".repeat(64) } : input);
  const result = assessResume(packet(), {
    provider: "codex", treeSha: TREE, inputs: changed, requestedReviewCalls: 0,
  });
  assert.equal(result.status, "rerun");
  assert.equal(result.proof.status, "invalid");
  assert.deepEqual(result.changedInputs, ["package-lock.json"]);
  assert.equal(result.evidence[0].reason, "input-changed");
});

test("scoped evidence keeps an unaffected contract check reusable after a lockfile change", () => {
  const allInputs = [
    ...inputs,
    { path: "contracts/order.json", sha256: "5".repeat(64) },
  ];
  const scopedPacket = {
    ...packet(),
    inputs: allInputs,
    evidence: [
      {
        id: "unit", status: "pass", treeSha: TREE,
        inputPaths: ["package-lock.json", "src/checkout.js"],
        inputFingerprint: fingerprintInputs(allInputs.slice(0, 2)), command: "node --test unit",
      },
      {
        id: "contract", status: "pass", treeSha: TREE,
        inputPaths: ["contracts/order.json"],
        inputFingerprint: fingerprintInputs([allInputs[2]]), command: "node --test contract",
      },
    ],
  };
  const currentInputs = allInputs.map(input => input.path === "package-lock.json"
    ? { ...input, sha256: "3".repeat(64) } : input);
  const result = assessResume(scopedPacket, {
    provider: "codex", treeSha: "b".repeat(40), inputs: currentInputs, requestedReviewCalls: 0, environment: "node22",
    commands: { unit: "node --test unit", contract: "node --test contract" },
  });
  assert.equal(result.status, "rerun");
  assert.deepEqual(result.evidence.map(item => [item.id, item.reason]), [
    ["unit", "input-changed"], ["contract", "reusable"],
  ]);
});

test("a changed tree and an exhausted review budget are explicit blockers", () => {
  const result = assessResume(packet(), {
    provider: "claude", treeSha: "b".repeat(40), inputs, requestedReviewCalls: 3,
  });
  assert.equal(result.status, "blocked");
  assert.ok(result.blockers.includes("requested review calls exceed the remaining budget"));
  assert.equal(result.proof.status, "invalid");
  assert.equal(result.evidence[0].reason, "tree-changed");
});

test("resume validation is data-only and rejects unsafe or malformed fingerprints", () => {
  assert.equal(fingerprintInputs(inputs), fingerprintInputs([...inputs].reverse()));
  const result = assessResume({ ...packet(), inputs: [{ path: "/tmp/private.env", sha256: "4".repeat(64) }] }, {
    provider: "codex", treeSha: TREE, inputs, requestedReviewCalls: 0,
  });
  assert.equal(result.status, "blocked");
  assert.ok(result.blockers.includes("packet inputs are invalid"));
  assert.doesNotMatch(result.blockers.join(" "), /private|env|4{8}/i);
});

test("do not reuse proof under a changed command, environment or unbound commit", () => {
  const prior={...packet(),environment:"node22"};
  const current={provider:"codex",treeSha:TREE,inputs,environment:"node22",
    commands:{unit:prior.evidence[0].command}};
  const valid=assessResume(prior,current);
  assert.equal(valid.status,"resume");
  for(const patch of [{commands:{}},{commands:{unit:"other"}},{environment:"node24"},{environment:null}])
    assert.equal(assessResume(prior,{...current,...patch}).evidence[0].reusable,false);
  const stale={...prior,evidence:[{...prior.evidence[0],treeSha:"c".repeat(40),inputPaths:inputs.map(i=>i.path)}]};
  assert.equal(assessResume(stale,{...current,treeSha:"b".repeat(40)}).evidence[0].reusable,false);
  assert.equal(assessResume(stale,{...current,inputs:null}).status,"blocked");
  assert.equal(assessResume({...prior,evidence:[...prior.evidence,...prior.evidence]},current).status,"blocked");
});
