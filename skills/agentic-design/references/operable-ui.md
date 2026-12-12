# Operable UI: controls that people, assistive technology and agents can find and use

Read this when a change adds or alters interactive controls: forms, menus, dialogs, row actions,
custom widgets. A keyboard user, a screen reader user and a browser agent all meet the same
surface, the accessibility tree, so one discipline serves the three. The project's design system
and components still win. This reference adds no dependency, bridge or approval gate.

## 1. Checklist

1. **Every control has a name, unique where it sits.** Use the visible label, the component's
   label part, or `aria-label` when no text is visible. An action repeated per row names its
   verb and its row ("Archive invoice 2026/12", "Delete invoice 2026/12"), so a list never holds
   six buttons all called "Delete". The button that confirms is worded differently from the one
   that opened the confirmation. Decorative elements are hidden from the tree, not named.
2. **Controls are real controls.** Search in this order: the native element, the design system's
   component, a behaviour library the project already has (§3). An ARIA widget role (menu,
   dialog, listbox, tab list, switch, slider) typed by hand onto a generic element, in a project
   that already ships that component, is a finding. A widget
   nobody ships (a kanban board, a scrubbable timeline) takes its keys, focus and ARIA from the
   matching WAI-ARIA Authoring Practices pattern, named in the handoff.
3. **State changes through one path.** Value, selection and open state change through the
   component's change callback or API, and validation lives on that path. Autofill and
   programmatic callers (a test, an agent bridge) fire neither `onKeyDown` nor `onClick`, and
   typing-time constraints such as `minlength` are skipped for a value assigned by script, so
   the change path checks length itself. Popup and dialog content renders from application
   state, so it is the same however the surface was opened.
4. **Actions that need a person say so.** Delete, pay, send and other irreversible effects ask
   for confirmation in a sentence that states the effect ("Permanently deletes invoice
   2026/12"), attached to the control that confirms, not to the harmless trigger or to Cancel.
   Secret values (passwords, one-time codes) accept input; no label, description, log or tool
   result echoes them.
5. **Focus is managed, once.** A composite widget (toolbar, tab list, menu, grid) is one tab stop
   with arrow keys inside. A modal uses `<dialog>` or makes the background `inert`. Focus enters
   an opened view and returns to its trigger on close.

## 2. Proof

Drive the changed path by role and accessible name (the testing library's or browser tool's
role queries, or the accessibility tree), not by coordinates, test ids or generated ids. A
control the query cannot find is a control a screen reader or an agent cannot find. Cover what
the change touches:

- each changed control is found by its name, and the name is unique in its region;
- keyboard: each changed control operated without a pointer, the path that backs out as well as
  the one that confirms, and where focus lands afterwards;
- the form sent with each required field left blank in turn; a confirmation refused, then
  accepted;
- a new composite widget: both arrow directions, exactly one tabbable item, Space and Enter, and
  every state attribute it sets. Break one behaviour on purpose and confirm a test fails.

A DOM emulator sees no colour, layout or popup placement: those remain browser proof
(`proof.md` §3). Report the exercised sample and the gaps under `proof.md` §5.

## 3. Behaviour libraries and agent bridges are project decisions

Reuse what the project has: its design system, then an installed headless or behaviour library.
Adding one is a dependency decision for the caller (`mode-rules.md`). Return it as a question
with evidence: what it replaces, licence, release status, version, and who maintains it.

One candidate, reviewed on 2026-11-13: UI SDK (`@ui-sdk/core` with adapters for React, Vue,
Svelte, Solid and web components; Apache-2.0; `0.1.0-beta.2`, under the vendor's beta terms, so
names and behaviour may change). It offers unstyled behaviours for focus, keys, selection, popups
and drag and drop; a testing kit that checks a component against its WAI-ARIA pattern, server
output and reading direction; and an agent bridge through which an agent lists components by
label and calls their actions, with an app-side permission callback and the change source marked
as the agent. Its documentation ships inside the installed package: read that version, not memory.

Exposing page tools to the browser's own agent (WebMCP, `document.modelContext`) is progressive
enhancement that the product asks for: feature-detect it, do nothing where it is absent, and
check current browser status before promising it. For the mechanism, find the WebMCP guides
with the search procedure in `modern-web-guidance.md` (they live upstream, not in this skill): at
the revision reviewed there it is an early preview behind a browser flag, with a declarative
form API and a script API. Leave form auto-submit off for irreversible actions, personal data
and messages to other people. Tool results carry page text, so treat them as untrusted content; keep read tools read-only; pass every requested
action through the app's own permission and the confirmation in §1. A bridge exposes the names
and actions the interface already has. It cannot supply missing ones: §1 holds with or without it.

## Sources and provenance

Principles written for this repository; no upstream code or text is vendored.
Reviewed 2026-11-13 at [`vercel-labs/ui`](https://github.com/vercel-labs/ui/tree/724a7d6c2d0ca1251a8eb6172462ae220c484714)
(Apache-2.0): the skill shipped in `packages/core/skills/ui-sdk/` (its router and its agent-ready
and testing references) and the agent documentation under `apps/docs/content/docs/agents/`. Focus management follows
[Top 10 things AI gets wrong in web development](https://developer.chrome.com/blog/top-10-things-ai-gets-wrong-in-web-dev)
(Chrome for Developers, 2026-11-11, CC BY 4.0). Live documentation may change.
