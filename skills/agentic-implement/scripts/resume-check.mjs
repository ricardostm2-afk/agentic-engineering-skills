// Deterministic validation for cross-session and Claude↔Codex handoffs.
// Inputs are safe identifiers and fingerprints supplied by the caller; this module never reads
// files, environment variables or command output and never grants effect authorization.
import { createHash } from "node:crypto";

const isRecord = value => value !== null && typeof value === "object" && !Array.isArray(value);
const nonEmpty = value => typeof value === "string" && value.trim().length > 0;
const hash = value => typeof value === "string" && /^[a-f0-9]{64}$/i.test(value);
const tree = value => typeof value === "string" && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value);
const provider = value => value === "claude" || value === "codex";
const safePath = value => nonEmpty(value) && !value.startsWith("/") && !value.includes("\\")
  && !value.split("/").some(part => part === ".." || part === "");

function normalizedInputs(inputs) {
  if (!Array.isArray(inputs)) throw new TypeError("inputs must be an array");
  const normalized = inputs.map(input => {
    if (!isRecord(input) || !safePath(input.path) || !hash(input.sha256)) {
      throw new TypeError("inputs must contain safe paths and SHA-256 fingerprints");
    }
    return { path: input.path, sha256: input.sha256.toLowerCase() };
  }).sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  if (normalized.some((input, index) => index > 0 && input.path === normalized[index - 1].path)) {
    throw new TypeError("inputs must not contain duplicate paths");
  }
  return normalized;
}

function normalizedPaths(paths) {
  if (!Array.isArray(paths) || paths.length === 0 || !paths.every(safePath)) {
    throw new TypeError("inputPaths must contain safe relative paths");
  }
  const result = [...new Set(paths)].sort();
  if (result.length !== paths.length) throw new TypeError("inputPaths must not contain duplicates");
  return result;
}

function scopedFingerprint(inputs, paths) {
  const wanted = normalizedPaths(paths);
  const byPath = new Map(normalizedInputs(inputs).map(input => [input.path, input]));
  const selected = wanted.map(path => byPath.get(path));
  if (selected.some(input => input === undefined)) return null;
  return fingerprintInputs(selected);
}

export function fingerprintInputs(inputs) {
  return createHash("sha256").update(JSON.stringify(normalizedInputs(inputs))).digest("hex");
}

function state(value, name, blockers) {
  if (!isRecord(value) || !tree(value.treeSha)) blockers.push(`${name} tree SHA is invalid`);
  let inputFingerprint = null;
  let inputs = value?.inputs;
  try {
    inputs = normalizedInputs(value?.inputs);
    inputFingerprint = fingerprintInputs(inputs);
  }
  catch { blockers.push(`${name} inputs are invalid`); }
  return { treeSha: value?.treeSha, inputs, inputFingerprint };
}

function validDecision(decision) {
  return isRecord(decision) && ["ts", "phase", "decision", "why", "evidence", "result"].every(field => nonEmpty(decision[field]));
}

function changedPaths(before, after) {
  const safeInputs = list => (Array.isArray(list) ? list : []).filter(input => safePath(input?.path)
    && typeof input?.sha256 === "string");
  const oldInputs = safeInputs(before), newInputs = safeInputs(after);
  const all = new Set([...oldInputs.map(input => input.path), ...newInputs.map(input => input.path)]);
  const oldByPath = new Map(oldInputs.map(input => [input.path, input.sha256.toLowerCase()]));
  const newByPath = new Map(newInputs.map(input => [input.path, input.sha256.toLowerCase()]));
  return [...all].sort().filter(path => oldByPath.get(path) !== newByPath.get(path));
}

export function assessResume(packet, current = {}) {
  const blockers = [];
  if (!isRecord(packet) || packet.schemaVersion !== 1) blockers.push("packet schemaVersion must be 1");
  if (!provider(packet?.session?.provider)) blockers.push("packet provider must be claude or codex");
  if (!provider(current?.provider)) blockers.push("current provider must be claude or codex");
  const packetState = state(packet, "packet", blockers);
  const currentState = state(current, "current", blockers);
  if (!Array.isArray(packet?.decisions) || !packet.decisions.every(validDecision)) {
    blockers.push("packet decisions are invalid");
  }
  if (!Array.isArray(packet?.evidence)) blockers.push("packet evidence is invalid");

  const review = isRecord(packet?.review) ? packet.review : {};
  const reviewValid = Number.isSafeInteger(review.limit) && review.limit >= 0
    && Number.isSafeInteger(review.used) && review.used >= 0 && review.used <= review.limit;
  if (!reviewValid) blockers.push("review budget is invalid");
  const requested = current?.requestedReviewCalls ?? 0;
  if (!Number.isSafeInteger(requested) || requested < 0) blockers.push("requested review calls are invalid");
  const allowed = reviewValid && Number.isSafeInteger(requested) && requested >= 0
    && review.used + requested <= review.limit;
  if (reviewValid && Number.isSafeInteger(requested) && requested >= 0 && !allowed) {
    blockers.push("requested review calls exceed the remaining budget");
  }

  const changedInputs = packetState.inputFingerprint && currentState.inputFingerprint
    ? changedPaths(packetState.inputs, currentState.inputs) : [];
  const treeChanged = tree(packetState.treeSha) && tree(currentState.treeSha)
    && packetState.treeSha.toLowerCase() !== currentState.treeSha.toLowerCase();
  const ids = new Set();
  const evidence = (Array.isArray(packet?.evidence) ? packet.evidence : []).map(item => {
    let inputPaths = null;
    try { inputPaths = item?.inputPaths === undefined ? null : normalizedPaths(item.inputPaths); }
    catch { return { id: isRecord(item) && nonEmpty(item.id) ? item.id : "unknown", reusable: false, reason: "malformed" }; }
    if (!isRecord(item) || !nonEmpty(item.id) || item.status !== "pass" || !tree(item.treeSha)
      || !hash(item.inputFingerprint) || !nonEmpty(item.command)) {
      return { id: isRecord(item) && nonEmpty(item.id) ? item.id : "unknown", reusable: false, reason: "malformed" };
    }
    if (ids.has(item.id)) blockers.push("duplicate evidence id");
    ids.add(item.id);
    if (!packetState.inputFingerprint || !currentState.inputFingerprint || !tree(packetState.treeSha) ||
      !tree(currentState.treeSha) || packetState.treeSha.toLowerCase() !== item.treeSha.toLowerCase()) {
      return { id: item.id, reusable: false, reason: "invalid-baseline" };
    }
    const baselineFingerprint = inputPaths === null
      ? packetState.inputFingerprint : scopedFingerprint(packetState.inputs, inputPaths);
    const currentFingerprint = inputPaths === null
      ? currentState.inputFingerprint : scopedFingerprint(currentState.inputs, inputPaths);
    if (baselineFingerprint === null || baselineFingerprint !== item.inputFingerprint.toLowerCase()) {
      return { id: item.id, reusable: false, reason: "evidence-baseline-mismatch" };
    }
    if ((treeChanged && inputPaths === null)
      || (!treeChanged && item.treeSha.toLowerCase() !== String(currentState.treeSha).toLowerCase())) {
      return { id: item.id, reusable: false, reason: "tree-changed" };
    }
    if (currentFingerprint === null || item.inputFingerprint.toLowerCase() !== currentFingerprint.toLowerCase()) {
      return { id: item.id, reusable: false, reason: "input-changed" };
    }
    if (!nonEmpty(packet.environment) || packet.environment !== current.environment ||
      !isRecord(current.commands) || !Object.hasOwn(current.commands,item.id) || current.commands[item.id] !== item.command) {
      return { id: item.id, reusable: false, reason: "execution-context" };
    }
    return { id: item.id, reusable: true, reason: "reusable", ...(inputPaths === null ? {} : { inputPaths }) };
  });
  const allReusable = evidence.length > 0 && evidence.every(item => item.reusable);
  const proofStatus = allReusable ? "reusable" : evidence.length > 0 ? "invalid" : "missing";
  const status = blockers.length > 0 ? "blocked" : proofStatus === "reusable" ? "resume" : "rerun";
  return {
    status,
    crossHost: provider(packet?.session?.provider) && provider(current?.provider)
      && packet.session.provider !== current.provider,
    decisions: Array.isArray(packet?.decisions) ? packet.decisions : [],
    evidence,
    proof: { status: proofStatus, treeChanged, changedInputs },
    changedInputs,
    blockers,
    review: {
      limit: review.limit, used: review.used, requested,
      remaining: reviewValid && Number.isSafeInteger(requested) && requested >= 0 ? Math.max(0, review.limit - review.used - requested) : 0,
      allowed: allowed && blockers.length === 0,
    },
  };
}
