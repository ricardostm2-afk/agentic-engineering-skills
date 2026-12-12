# Code and product text conventions

Apply these defaults only where relevant to the changed work. Current user/project rules and
established source conventions take precedence. The writer applies them in step 6 of
`agentic-implement`; the reviewer checks the diff against them (the standards lens of
`agentic-code-review`). The interface has its own source: the project's design system and
`<agentic-design>/references/ui-without-slop.md` (`<agentic-design>` is the sibling skill located as
`agentic-implement`'s `SKILL.md` describes; normally the neighboring folder).

## Code

- When the task leaves a shape to choose (types, where a check goes, a retried or concurrent
  operation, replacing an internal interface), use `design-defaults.md`. Existing patterns and
  the allowed scope win over it.
- Values that vary across the project's supported environments, deployments or customers come
  from data or configuration; examples use example domains.
- When the change touches empty-data or incomplete-configuration behavior, cover the relevant
  state with appropriate checks. Affected user-facing screens explain what is missing.
- When removing forbidden hardcoding, search the affected production paths for the specific
  values or patterns; report remaining matches and intended exceptions.
- When the user corrects a mistake class that was corrected before (this session, an earlier one,
  or an `AGENTS.md` rule), fix it and do not add another prose line: follow
  `<agentic-code-review>/references/encode-corrections.md` within the authorized scope, or
  propose its check as a diff.
- Comments are not a defense: they go stale, nothing enforces them, and the next agent copies a
  commented workaround as an approved pattern. Do not add a comment that explains, justifies or
  apologizes for a workaround (a timer that hides an ordering problem, a cast, a retry, a disabled
  check): fix the cause, or report it open. A constraint comment (“do not remove”, “keep this
  order”) becomes the cheapest check in scope (type, test, lint) when one fits; otherwise keep it
  and report the constraint as unenforced. Keep comments that state what code cannot: an external
  contract or bug outside the repo (with its link), a non-obvious unit, or a required suppression's
  reason. Respect the project's existing comment and documentation conventions (public API docs,
  license headers, generated markers).

## Product text

- Follow the current project's explicit language and locale requirements. Where none are declared,
  preserve the affected product surface's existing language, spelling, vocabulary, date and number formats.
- Text the end user reads (screen, PDF, email, SMS, including server-generated text) says what
  happens in domain language: no marketing or jargon, following B14 and B15 of
  `<agentic-design>/references/ui-without-slop.md`.
- Published text serves its reader: no working notes (“From an SEO perspective…”, “Before
  publishing, …”) or unsourced statistics reach it.
- Prose for the person supervising the work (final message, PR or commit body, documentation) has
  its own habits in `writing.md`. They are not review findings and never change a required format.
- Images: the filename describes what is visible, in the product's language (lowercase, hyphens,
  no accents), never the tool that generated it; `alt` describes it (on a public site, with brand
  and location); `width` and `height` match the file; crop in the file rather than `object-position`.
  Filename and `alt` count in image search, and a file crop applies everywhere the image appears.
