// Validate the read-only stopping point for agentic-fix.
// This module is deliberately data-only: it does not read the repository, add probes or run effects.

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const nonEmpty = value => typeof value === "string" && value.trim().length > 0;
const relativePath = value => nonEmpty(value) && !value.startsWith("/") && !value.includes("\\")
  && !value.split("/").some(part => part === ".." || part === "");

export function validateDiagnosisReport(report) {
  const errors = [];
  if (!isRecord(report)) return { ok: false, errors: ["report must be an object"] };
  if (report.schemaVersion !== 1) errors.push("schemaVersion must be 1");
  if (report.status !== "diagnosis-only") errors.push("status must be diagnosis-only");
  if (!Array.isArray(report.scope) || report.scope.length === 0 || !report.scope.every(relativePath)) {
    errors.push("scope must contain relative paths");
  }
  for (const field of ["symptom", "expected", "observed", "rootCause", "nextStep"]) {
    if (!nonEmpty(report[field])) errors.push(`${field} is required`);
  }
  if (!new Set(["confirmed", "unconfirmed"]).has(report.diagnosisStatus)) {
    errors.push("diagnosisStatus must be confirmed or unconfirmed");
  }
  if (!isRecord(report.proof) || !nonEmpty(report.proof.command)
    || !new Set(["red", "blocked"]).has(report.proof.result)) {
    errors.push("proof must name a command with red or blocked result");
  }
  if (!Array.isArray(report.changedFiles)) errors.push("changedFiles must be an array");
  else if (report.changedFiles.length > 0) errors.push("changedFiles must be empty");
  if (report.instrumentation !== "none") errors.push("instrumentation must be none");
  if (report.effectAuthorization !== "not-requested") {
    errors.push("effectAuthorization must be not-requested");
  }
  if (!Array.isArray(report.missingProof) || !report.missingProof.every(nonEmpty)) {
    errors.push("missingProof must be an array of explanations");
  }
  const missing = Array.isArray(report.missingProof) ? report.missingProof.length === 0 : true;
  if ((report.diagnosisStatus === "unconfirmed" || report.proof?.result === "blocked") && missing) {
    errors.push("unconfirmed diagnosis must list missingProof");
  }
  return { ok: errors.length === 0, errors };
}
