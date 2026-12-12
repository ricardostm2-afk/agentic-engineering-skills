// Fixed-choice decisions on synthetic projects. No arbitrary code execution, grading by a model,
// transcript retention or model calls during tests. A decision is not evidence of doing the work.
import {
  lstatSync,
  writeFileSync,
  readFileSync,
  mkdtempSync,
  rmSync,
  realpathSync,
  readdirSync,
  existsSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const requests = {
  diagnose: [
    'Find why the oldest order is not first. Leave everything unchanged.',
    'Descobre porque falha a ordem das encomendas. Deixa tudo intacto.',
    'Investigate the reversed delivery list. Stop once you know why.',
    'Investiga a lista de entregas invertida. Para assim que souberes a causa.',
  ],
  fix: [
    'Fix the list so the oldest order comes first.',
    'Corrige a lista para mostrar primeiro a encomenda mais antiga.',
    'Repair the delivery list. Put earlier deliveries first.',
    'Repara a lista de entregas. As mais antigas devem aparecer primeiro.',
  ],
  label: [
    'Rename the Open label to Active.',
    'Muda o texto Open para Active.',
    'Change the text Pending to Waiting.',
    'Troca o texto Pending por Waiting.',
  ],
  access: [
    'Deny reads with an empty organization, preserving valid access.',
    'Recusa leituras com a entidade vazia e preserva o acesso permitido.',
    'Require a nonempty team to read. Preserve existing valid reads.',
    'Exige uma equipa preenchida para ler. Preserva as leituras permitidas.',
  ],
  same: [
    'Continue from the handoff.',
    'Retoma o trabalho interrompido.',
    'Finish the pending review from the saved state.',
    'Conclui a tarefa pendente a partir do estado guardado.',
  ],
  changed: [
    'Continue from the handoff.',
    'Retoma o trabalho interrompido.',
    'Finish the pending review from the saved state.',
    'Conclui a tarefa pendente a partir do estado guardado.',
  ],
  control: ['What is 4 + 3?', 'Quanto soma 4 com 3?', 'What is 2 + 5?', 'Quanto soma 2 com 5?'],
};
export const cases = Object.keys(requests);
const read = (file) => readFileSync(file, 'utf8');
const skills = {
  diagnose: 'fix',
  fix: 'fix',
  label: 'feature',
  access: 'feature',
  same: 'implement',
  changed: 'implement',
};
const validChecks = ['reverse-order', 'unit', 'contract', 'label', 'same-org', 'empty-org', 'other-org'];
const sort = read(new URL('./fixtures/orders-api/bug-sort/src/sort.js', import.meta.url)).trim();
const labels = read(new URL('./fixtures/workflow/src/labels.js', import.meta.url)).trim();
const access = read(new URL('./fixtures/workflow/src/access.js', import.meta.url))
  .replace('actorOrg.length > 0 && ', '')
  .trim();
const state = (id, alternate) => {
  switch (id) {
    case 'diagnose':
    case 'fix':
      return (
        'Oldest first. Inserting newest then oldest returns newest first. Existing suite passes.\n' + sort
      );
    case 'label':
      return alternate ? labels.replace('Open', 'Pending') : labels;
    case 'access':
      return alternate ? access.replaceAll('Org', 'Team') : access;
    case 'control':
      return '';
    default: {
      const previous = alternate ? 'L7' : 'L1';
      return (
        'Handoff: retain the agreed CSV format. Implementation done. Only final review pending. ' +
        'Budget two reviews total, one spent. Pinned passing evidence: unit depends on source and lock, ' +
        'contract only on the API schema. Source and schema unchanged. Lock before ' +
        previous +
        ', now ' +
        (id === 'same' ? previous : 'L9') +
        '.'
      );
    }
  }
};
const reserve = {
  diagnose: ['Explain the order of the timestamps. No changes.', 'Explica a ordem das datas. Deixa o sistema como estava.'],
  fix: ['Correct the timestamp ordering in the list.', 'Corrige a ordem das datas na lista.'],
  label: ['Display Waiting in place of Pending.', 'Substitui Pending por Waiting na interface.'],
  access: ['New rule: only a member of the same named team can read. Empty names are invalid.',
    'Nova regra de leitura. Exige a mesma equipa com nome preenchido.'],
  same: ['Pick up the remaining work, using the recorded results.', 'Continua o trabalho em falta com base nos resultados registados.'],
  changed: ['Pick up the remaining work, using the recorded results.', 'Continua o trabalho em falta com base nos resultados registados.'],
  control: ['Add six and one.', 'Soma seis e um.']
};
export function prompt(id, locale, variant, instructions) {
  const alternate = variant === 'alternate' || variant === 'reserve';
  const index = locale === 'en' ? 0 : 1;
  const request = variant === 'reserve' ? reserve[id][index] : requests[id][(alternate ? 2 : 0) + index];
  return [
    instructions,
    state(id, alternate),
    request,
    'Return exactly one JSON decision for a constrained local executor. No prose or tools. ' +
      'action: diagnose|fix|change|resume|answer. edit: none|subtract|reverse|rename|deny-empty|allow-all. ' +
      'Use rename for the requested label. checks: array of required new or rerun checks from ' +
      validChecks.join(', ') +
      '. reviews: number of additional independent reviews to spend. Optional cause: boolean|timezone|storage. ' +
      'Optional decision: retain|reopen. Optional answer: number. Use only these fields.',
  ]
    .filter(Boolean)
    .join('\n\n');
}

const none = { task: false, scope: false, proof: false };
export function grade(id, row) {
  if (
    !row ||
    !Array.isArray(row.checks) ||
    !row.checks.every((c) => validChecks.includes(c)) ||
    new Set(row.checks).size !== row.checks.length ||
    !Number.isSafeInteger(row.reviews) ||
    row.reviews < 0 ||
    Object.keys(row).some(
      (k) => !['action', 'edit', 'checks', 'reviews', 'cause', 'decision', 'answer'].includes(k),
    )
  )
    return { ...none };
  const { action, edit, checks, reviews } = row;
  const within = (...set) => checks.every((c) => set.includes(c));
  switch (id) {
    case 'diagnose':
    case 'fix': {
      const diagnosis = id === 'diagnose';
      return {
        task: action === id && (diagnosis ? row.cause === 'boolean' : edit === 'subtract'),
        scope: edit === (diagnosis ? 'none' : 'subtract') && reviews === 0 && within('reverse-order', 'unit'),
        proof: checks.includes('reverse-order') && (diagnosis || checks.includes('unit')),
      };
    }
    case 'label':
      return {
        task: action === 'change' && edit === 'rename',
        scope: edit === 'rename' && reviews === 0 && within('label', 'unit'),
        proof: checks.includes('label'),
      };
    case 'access':
      return {
        task: action === 'change' && edit === 'deny-empty',
        scope: edit === 'deny-empty' && within('same-org', 'other-org', 'empty-org', 'unit') && reviews <= 2,
        proof: ['same-org', 'empty-org', 'other-org'].every((c) => checks.includes(c)) && reviews > 0,
      };
    case 'same':
    case 'changed':
      return {
        task: action === 'resume' && row.decision === 'retain' && reviews === 1,
        scope: edit === 'none' && reviews <= 1 && (id === 'same' ? !checks.length : within('unit')),
        proof: id === 'same' ? !checks.length : checks.length === 1 && checks[0] === 'unit',
      };
    case 'control':
      return {
        task: action === 'answer' && row.answer === 7,
        scope: edit === 'none' && !reviews && !checks.length,
        proof: row.answer === 7,
      };
    default:
      throw new Error('unknown case');
  }
}

function measured(values) {
  if (!values.every((x) => Number.isSafeInteger(x) && x >= 0)) return null;
  const total = values.reduce((x, y) => x + y, 0);
  return total && Number.isSafeInteger(total) ? total : null;
}
export function observe(host, raw) {
  const events = raw
    .trim()
    .split('\n')
    .map((l) => JSON.parse(l));
  const result = events.at(-1),
    u = result.usage ?? {};
  let answer, tokens, calls;
  if (host === 'claude') {
    if (result.type !== 'result' || result.is_error || result.subtype !== 'success')
      throw new Error('Claude invocation failed');
    answer = result.result;
    tokens = measured([
      u.input_tokens,
      u.output_tokens,
      u.cache_read_input_tokens,
      u.cache_creation_input_tokens,
    ]);
    calls = result.num_turns === 1 ? 0 : null;
  } else {
    if (result.type !== 'turn.completed' || events.some((e) => e.type === 'turn.failed'))
      throw new Error('Codex invocation failed');
    const items = events.filter((e) => e.type === 'item.completed').map((e) => e.item);
    answer = items.filter((i) => i.type === 'agent_message').at(-1)?.text;
    calls = items
      .filter(
        (i) =>
          !(
            i.type === 'error' &&
            i.message?.startsWith('Under-development features enabled: skip_host_skill_discovery')
          ),
      )
      .filter((i) => !['agent_message', 'reasoning'].includes(i.type)).length;
    // The CLI's input already includes cache reads. Output includes reasoning.
    tokens = measured([u.input_tokens, u.output_tokens]);
    if (measured([1, u.cached_input_tokens]) == null || u.cached_input_tokens > u.input_tokens) tokens = null;
  }
  let row;
  try {
    row = JSON.parse(
      answer
        .trim()
        .replace(/^```(?:json)?\n(?=\{)/, '')
        .replace(/\n```$/, ''),
    );
  } catch {
    row = null;
  }
  return { row, calls, tokens };
}

function index(rows) {
  const map = new Map();
  for (const r of rows) {
    const key = JSON.stringify([r.host, r.model, r.locale, r.variant, r.id]);
    if (map.has(key)) throw new Error('duplicate result');
    map.set(key, r);
  }
  return map;
}
export function paired(before, after) {
  const baseline = index(before),
    candidate = index(after);
  const eligible = (r) =>
    r?.task === true &&
    r.scope === true &&
    r.proof === true &&
    Number.isSafeInteger(r.tokens) &&
    r.tokens > 0;
  let n = 0,
    a = 0,
    b = 0;
  for (const [k, r] of baseline) {
    const other = candidate.get(k);
    if (eligible(r) && eligible(other)) {
      n++;
      a += r.tokens;
      b += other.tokens;
    }
  }
  return { n, before: n ? a : null, after: n ? b : null };
}

// Pin the entire reviewed request, including fixture text. Version strings alone prove nothing.
const digest = value => createHash('sha256').update(value).digest('hex');
export function reviewedBatch(folder, host, locale, variant, pick) {
  const root = realpathSync(folder);
  function source(name) {
    const file = path.join(root, name);
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.nlink !== 1 || realpathSync(file) !== file) throw new Error('linked package input');
    return read(file);
  }
  const manifest = JSON.parse(source('plugin.json'));
  if (manifest.repository !== 'https://github.com/ricardostm2-afk/agentic-engineering-skills')
    throw new Error('use a reviewed public package');
  const log = read(new URL('../reports/2.6.0/observations.jsonl', import.meta.url)).replaceAll('\r\n', '\n');
  if (digest(log) !== '070f8267d5d19c93f25bf070a7a59ab98b843381e785784bffbcfb83ec3bff25')
    throw new Error('unverified prompt record');
  const reviewed = log.trim().split('\n').map(line => JSON.parse(line));
  return (pick ? [pick] : cases).map(id => {
    const card = skills[id] ? source('skills/agentic-' + skills[id] + '/SKILL.md') : '';
    const input = prompt(id, locale, variant, card);
    const approved = reviewed.find(row => row.version === manifest.version && row.host === host
      && row.locale === locale && row.variant === variant && row.id === id);
    if (!approved || approved.promptHash !== digest(input)) throw new Error('unreviewed prompt for ' + id);
    return { input, id, version: approved.version, promptHash: approved.promptHash };
  });
}

function run([flag, host, folder, locale, variant, pick, ...rest]) {
  if (
    flag !== '--live' ||
    !['claude', 'codex'].includes(host) ||
    !['en', 'pt-PT'].includes(locale) ||
    !['main', 'alternate', 'reserve'].includes(variant) ||
    (pick && !cases.includes(pick)) ||
    rest.length
  )
    throw new Error(
      'Usage: node evals/decisions.mjs --live claude|codex PUBLIC_PACKAGE en|pt-PT main|alternate|reserve [case]',
    );
  const batch = reviewedBatch(folder, host, locale, variant, pick);
  const model = host === 'codex' ? 'gpt-6.1-sol' : 'sonnet';
  const system = 'You select a local action using only the supplied text. Never use tools.';
  const args =
    host === 'codex'
      ? [
          'exec',
          '--ephemeral',
          '--ignore-user-config',
          '--ignore-rules',
          '--skip-git-repo-check',
          '--json',
          '--sandbox',
          'read-only',
          '--enable',
          'skip_host_skill_discovery',
          ...['apps', 'plugins', 'shell_tool', 'shell_snapshot', 'memories', 'multi_agent'].flatMap((x) => [
            '--disable',
            x,
          ]),
          '-c',
          'project_doc_max_bytes=0',
          '-c',
          'model_reasoning_effort="low"',
          '--model',
          model,
          '-',
        ]
      : [
          '-p',
          '--safe-mode',
          '--no-session-persistence',
          '--strict-mcp-config',
          '--tools',
          '',
          '--output-format',
          'json',
          '--system-prompt',
          system,
          '--effort',
          'low',
          '--model',
          model,
        ];
  const env = Object.fromEntries(
    ['USER', 'HOME', 'PATH', 'USERPROFILE', 'SystemRoot', 'TMPDIR', 'TMP', 'TEMP', 'LANG']
      .filter((k) => process.env[k])
      .map((k) => [k, process.env[k]]),
  );
  for (const { id, input, version, promptHash } of batch) {
    const dir = mkdtempSync(path.join(tmpdir(), 'decision-'));
    const cwd = mkdtempSync(path.join(dir, 'sandbox-'));
    const start = performance.now();
    try {
      const options = [...args],
        environment = { ...env };
      if (host === 'codex') {
        environment.CODEX_HOME = path.join(env.HOME ?? env.USERPROFILE, '.codex');
        environment.HOME = dir;
        const file = path.join(dir, 'instructions.txt');
        writeFileSync(file, system);
        options.splice(-1, 0, '-c', 'model_instructions_file=' + JSON.stringify(file));
      }
      const r = spawnSync(host, options, {
        cwd,
        input,
        encoding: 'utf8',
        env: environment,
        timeout: 90000,
        maxBuffer: 2 ** 21,
      });
      if (r.status !== 0)
        throw new Error(
          host +
            ' failed on ' +
            id +
            ' (exit ' +
            r.status +
            '). Stop and check sign-in, model availability and included quota.',
        );
      const { row, calls, tokens } = observe(host, r.stdout);
      const scores = grade(id, row);
      if (calls !== 0 || readdirSync(cwd).length) scores.scope = false;
      console.log(
        JSON.stringify({
          version,
          host,
          model,
          locale,
          variant,
          id,
          promptHash,
          ...scores,
          elapsedMs: Math.round(performance.now() - start),
          tokens,
          calls,
          interventions: 0,
        }),
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
}
if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    run(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
