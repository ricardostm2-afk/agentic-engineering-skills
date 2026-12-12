import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyRelease } from "./release-check.mjs";

const SHA = "a".repeat(40);
const facts = (overrides = {}) => ({
  schemaVersion: 1,
  expectedSha: SHA,
  observedSha: SHA,
  smoke: { status: "passed", command: "npm run smoke" },
  migration: { status: "compatible" },
  rollback: { plan: "restore the previous release SHA", verified: true },
  stopCriteria: ["SHA mismatch", "smoke failure", "migration incompatibility", "rollback unavailable"],
  authorization: { mode: "read-only", requestedEffects: [], authorized: false },
  ...overrides,
});

test("optional release verification is ready only when observed SHA, smoke, migration and rollback agree", () => {
  assert.deepEqual(verifyRelease(facts()), {
    status: "ready",
    canApplyEffects: false,
    observedShaMatches: true,
    smoke: "passed",
    migration: "compatible",
    rollback: "verified",
    authorization: "read-only",
    reasons: [],
  });
});

test("release verification stops on a stale SHA and never echoes release data", () => {
  const result = verifyRelease(facts({ observedSha: "b".repeat(40) }));
  assert.equal(result.status, "stop");
  assert.equal(result.canApplyEffects, false);
  assert.equal(result.observedShaMatches, false);
  assert.ok(result.reasons.includes("observed SHA differs from expected SHA"));
  assert.doesNotMatch(result.reasons.join(" "), /bbbb|aaaa/);
});

test("release verification stops on missing compatibility, rollback proof or effect authorization", () => {
  const result = verifyRelease(facts({
    migration: { status: "not-run" },
    rollback: { plan: "", verified: false },
    authorization: { mode: "read-only", requestedEffects: ["migrate"], authorized: false },
  }));
  assert.equal(result.status, "stop");
  assert.ok(result.reasons.includes("migration compatibility is not proven"));
  assert.ok(result.reasons.includes("rollback plan is missing or unverified"));
  assert.ok(result.reasons.includes("requested effects lack explicit authorization"));
});

test("read-only release checks reject incomplete stop criteria and contradictory authority", () => {
  const { stopCriteria, authorization } = facts();
  for (const criterion of stopCriteria) {
    const partial = stopCriteria.filter(value => value !== criterion);
    assert.equal(verifyRelease(facts({ stopCriteria: partial })).status, "stop", criterion);
  }
  for (const requestedEffects of [[], ["migrate"]]) {
    const result = verifyRelease(facts({ authorization: { ...authorization, requestedEffects, authorized: true } }));
    assert.equal(result.status, "stop");
    assert.equal(result.canApplyEffects, false);
  }
});
