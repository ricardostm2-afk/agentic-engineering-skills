// Optional release verification. It evaluates supplied facts only; it never reads the host,
// deploys, migrates, rolls back or treats authorization as an instruction to perform an effect.

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const nonEmpty = value => typeof value === "string" && value.trim().length > 0;
const sha = value => typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value);
const requiredStops = ["SHA mismatch", "smoke failure", "migration incompatibility", "rollback unavailable"];
const oneOf = (value, values) => values.includes(value);

export function verifyRelease(facts) {
  const reasons = [];
  if (!isRecord(facts) || facts.schemaVersion !== 1) reasons.push("schemaVersion must be 1");
  const expectedValid = isRecord(facts) && sha(facts.expectedSha);
  const observedValid = isRecord(facts) && sha(facts.observedSha);
  const observedShaMatches = expectedValid && observedValid && facts.expectedSha.toLowerCase() === facts.observedSha.toLowerCase();
  if (!expectedValid || !observedValid) reasons.push("expected and observed SHAs must be full hexadecimal SHAs");
  else if (!observedShaMatches) reasons.push("observed SHA differs from expected SHA");

  const smoke = isRecord(facts?.smoke) ? facts.smoke : {};
  if (!oneOf(smoke.status, ["passed", "failed", "not-run"]) || !nonEmpty(smoke.command)) {
    reasons.push("smoke check is missing");
  } else if (smoke.status !== "passed") reasons.push("smoke check did not pass");

  const migration = isRecord(facts?.migration) ? facts.migration : {};
  if (!oneOf(migration.status, ["compatible", "incompatible", "not-applicable", "not-run"])) {
    reasons.push("migration compatibility is missing");
  } else if (!oneOf(migration.status, ["compatible", "not-applicable"])) {
    reasons.push("migration compatibility is not proven");
  }

  const rollback = isRecord(facts?.rollback) ? facts.rollback : {};
  if (!nonEmpty(rollback.plan) || rollback.verified !== true) {
    reasons.push("rollback plan is missing or unverified");
  }

  if (!Array.isArray(facts?.stopCriteria) || !requiredStops.every(reason => facts.stopCriteria.includes(reason))
    || !facts.stopCriteria.every(nonEmpty)) {
    reasons.push("stop criteria are missing");
  }

  const authorization = isRecord(facts?.authorization) ? facts.authorization : {};
  const requestedEffects = Array.isArray(authorization.requestedEffects)
    && authorization.requestedEffects.every(nonEmpty) ? authorization.requestedEffects : null;
  if (authorization.mode !== "read-only" || requestedEffects === null || typeof authorization.authorized !== "boolean") {
    reasons.push("effect authorization is missing");
  } else if (requestedEffects.length > 0 && authorization.authorized !== true) {
    reasons.push("requested effects lack explicit authorization");
  } else if (authorization.authorized || requestedEffects.length > 0) {
    reasons.push("read-only verification requires no requested or authorized effects");
  }

  return {
    status: reasons.length === 0 ? "ready" : "stop",
    canApplyEffects: false,
    observedShaMatches,
    smoke: oneOf(smoke.status, ["passed", "failed", "not-run"]) ? smoke.status : "invalid",
    migration: oneOf(migration.status, ["compatible", "incompatible", "not-applicable", "not-run"])
      ? migration.status : "invalid",
    rollback: rollback.verified === true && nonEmpty(rollback.plan) ? "verified" : "unverified",
    authorization: authorization.mode === "read-only" ? "read-only" : "invalid",
    reasons,
  };
}
