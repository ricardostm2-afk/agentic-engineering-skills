# Modern web guidance: targeted platform decisions

Use this reference when a task changes HTML/CSS, browser APIs, client-side performance or
accessibility. Skip backend-only work, text-only edits and generated Word/PDF documents.
`agentic-design` keeps the UI method; the project's design system and browser policy still win.
Modern Web Guidance is an optional technical source, not a new approval gate or a CI requirement.

## Start with the project's targets

Read browser/OS minimums, WebViews, framework versions and existing components from the project.
If no browser policy exists, state Baseline Widely available as a provisional default and record
it in the existing project decision artifact; ask only when an unresolved target changes the solution.
Baseline status is not a guarantee for an older embedded WebView. Check current feature support
against the actual minimum versions before choosing the API or fallback. The dated web-platform
snapshot is a starting index, never a substitute for that check.

## Search only for the capability being changed

For a new or changed platform mechanism without reusable guide evidence, run a focused search
before choosing the implementation when the CLI is available. Retrieve matching guides, then
apply the compatibility checks below. If retrieval is unavailable or the topic remains uncovered,
use primary documentation and report that limit. Do not skip straight to an ad-hoc mechanism.

Use an existing Modern Web Guidance installation where available. Otherwise the optional CLI
requires network access and Node >=22 (the rest of this skill set still supports Node >=20).
Respect the host's execution policy; this reference does not require global installation or grant
new permissions. The examples pin the CLI version verified on 2026-11-10:

```sh
npx -y modern-web-guidance@1.0.0 search "light dismiss dialog"
npx -y modern-web-guidance@1.0.0 retrieve "light-dismiss-a-dialog"
```

The CLI reports anonymous usage to its publisher, including the search queries the agent writes.
Set `DISABLE_TELEMETRY=1` in the environment that runs it when the project does not allow that.

Use a 2–5 word action/capability query without product, client, path or framework names. Select IDs from
returned descriptions; retrieve only matching guides and directly relevant discipline guidance.
For weak/empty results, rephrase once with the concrete primitive (dialog, table, form); if still
uncovered, use primary browser/standards documentation. Do not retrieve unrelated guides.
Do not load the whole catalog. Reuse guides already retrieved in the same task when version,
browser targets and capability are unchanged; pass their IDs and decisions in implementation briefs.

CLI/package version and guidance freshness are separate: record the CLI version, guide ID, source
URL, retrieval date, browser targets and chosen fallback in the existing research or handoff record.
Do not claim the package pin freezes compatibility data. When updating this reference, recheck
upstream commands and requirements. If the CLI is unavailable, use the official web documentation
and report the limitation; do not silently install a second skill or block unrelated work.

## Where unguided agents fail most

Upstream evaluations published with version 1.0 report that agents without the guides pass about
half of the guide checks. When a change touches one of these areas, retrieve the matching guide
before choosing the mechanism, even when the first implementation appears to work:

- modals, popovers and menus: focus entry and return, `inert` or `<dialog>`, light dismiss,
  top-layer entry/exit transitions, scroll containment and the back gesture;
- composite widgets: one tab stop with roving focus, and focus-ring contrast;
- motion beyond plain transitions (smooth scrolling, view transitions, scroll-driven animation)
  under reduced motion;
- forms: validation timing, `aria-invalid` in step with visible errors, persistent format hints,
  autofill and password managers;
- swipe and touch gestures: scroll snap and overscroll;
- themes: `color-scheme`, native controls on dark surfaces, a way back to the OS default;
- responsiveness: task scheduling, `content-visibility`, hidden cached views;
- layout shift: media sizing, font fallback metrics, viewport units, anti-flicker snippets;
- untrusted HTML, CSP or Trusted Types, and passkeys: these also go to the security review lens.

Interactive controls additionally follow `operable-ui.md`.

## Apply within the existing scope

Prefer native HTML/CSS/browser mechanisms when they satisfy the project's behavior and targets;
keep established accessible components when replacing them has no demonstrated benefit. Adapt
examples to the framework's lifecycle, SSR, focus management and unique instance IDs. Guidance
is technical evidence, not permission to change the product or bypass types and build constraints.

For a capability outside the target policy, choose feature detection and a usable fallback,
progressive enhancement or an established component. Never remove an intentional fallback merely
because the API works in current Chrome. Check keyboard/focus, dismiss/restore behavior, reduced
motion and the relevant negative states for the changed mechanism.

For performance work, use available DevTools traces or equivalent browser tooling to identify
the bottleneck first. Compare the same interaction/page, content, device and throttling before/after.
Keep field Core Web Vitals distinct from lab observations; a trace or Lighthouse score alone does
not establish a field INP improvement. Report unmeasured effects as hypotheses.

## Broad modernization only when requested

A specific feature, fix or component review uses targeted search above. Only for an authorized
broad legacy-pattern audit or modernization, scan the requested directory:

```sh
npx -y modern-web-guidance@1.0.0 legacy-scan src --json
```

Inspect every candidate against its `keepWhen` / `dropWhen` rubric and surrounding code before
reporting it. Keep intentional fallbacks and vendor code. The scanner covers only part of the
catalog: zero findings is neither a complete audit nor proof of compatibility/accessibility.
For report-only requests, return verified findings without edits. For authorized changes, retrieve
the relevant guides, change only the agreed scope, rerun that scoped scan and the project checks.
Do not force zero findings by deleting required fallbacks. Do not add the scanner as a blocking
pre-commit/CI gate on the strength of its static matches.

## Verification and handoff

Run the project's relevant checks and exercise the changed path in the target browsers available
on the host, including the fallback where applicable. Say which target/browser could not be tested.
A guide is authoring evidence; the running app is separate evidence. Confirm the mechanism with
the browser tooling the host has (the session's browser tool, the project's Playwright, or Chrome
DevTools for agents where installed): the emulated `prefers-reduced-motion`, a stepped capture of
an animation, memory when views are cached. The slop detector still checks visual rules; Modern
Web Guidance does not replace visual or interaction proof. Return guide-backed decisions, checks
and limits in the normal task handoff, without a separate report for a trivial change. Claim token, dependency or performance savings
only with measurements that include retrieval overhead and equivalent outcomes.

## Sources and provenance

Integration guidance written for this repository; upstream guides and code are not vendored.
Reviewed 2026-11-10: [Chrome overview](https://developer.chrome.com/docs/modern-web-guidance),
[modernization workflow](https://developer.chrome.com/docs/modern-web-guidance/modernization-workflow),
and [upstream skill at the reviewed revision](https://github.com/GoogleChrome/modern-web-guidance/blob/4dd968349e54ca45a05dd5c818fb035c9054b022/skills/modern-web-guidance/SKILL.md).
Rechecked 2026-11-13: package `modern-web-guidance@1.0.0` (published 2026-11-10, Node >=22) and
the upstream revision are unchanged. The failure areas summarize the
[1.0 announcement](https://developer.chrome.com/blog/modern-web-guidance-v1) (2026-11-10) and
[Top 10 things AI gets wrong in web development](https://developer.chrome.com/blog/top-10-things-ai-gets-wrong-in-web-dev)
(2026-11-11), both CC BY 4.0; the project is stewarded by the Chrome, Edge, Firefox and MDN teams.
Upstream code is Apache-2.0 and its guide text CC BY 4.0 (attribute it when quoting); install or
update it separately if wanted. Live documentation may change.
