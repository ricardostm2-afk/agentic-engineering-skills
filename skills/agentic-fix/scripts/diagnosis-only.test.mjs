import assert from "node:assert/strict";
import { test } from "node:test";
import { validateDiagnosisReport } from "./diagnosis-only.mjs";

const report = (overrides = {}) => ({
  schemaVersion: 1,
  status: "diagnosis-only",
  scope: ["src/checkout.js"],
  symptom: "checkout returns 500 for a valid cart",
  expected: "the cart is accepted",
  observed: "the request fails before persistence",
  diagnosisStatus: "unconfirmed",
  rootCause: "the failing boundary is not established",
  proof: { command: "node --test test/checkout.test.mjs", result: "red" },
  nextStep: "obtain the missing database trace before editing",
  changedFiles: [],
  instrumentation: "none",
  effectAuthorization: "not-requested",
  missingProof: ["which adapter rejected the request"],
  ...overrides,
});

test("a diagnosis-only packet is valid without claiming a fix", () => {
  assert.deepEqual(validateDiagnosisReport(report()), { ok: true, errors: [] });
});

test("diagnosis-only rejects edits, repository instrumentation and hidden proof gaps", () => {
  const result = validateDiagnosisReport(report({
    changedFiles: ["src/checkout.js"],
    instrumentation: "repo",
    missingProof: [],
  }));
  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("changedFiles must be empty"));
  assert.ok(result.errors.includes("instrumentation must be none"));
  assert.ok(result.errors.includes("unconfirmed diagnosis must list missingProof"));
  assert.doesNotMatch(result.errors.join(" "), /database|secret|token/i);
});

test("a confirmed diagnosis may stop with no missing proof but still cannot authorize effects", () => {
  const result = validateDiagnosisReport(report({
    diagnosisStatus: "confirmed",
    rootCause: "the adapter drops the required cart identifier",
    missingProof: [],
  }));
  assert.equal(result.ok, true);
});
