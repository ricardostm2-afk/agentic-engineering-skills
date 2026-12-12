# Method sources

This workflow expresses the following ideas in its own words; it does not vendor article text.

- [Solving code review at Anthropic](https://claude.dev/blog/solving-code-review-at-anthropic/):
  verification layers, independent agent review, risk-based effort, evidenced findings and bounded rounds.
- [Maintaining software with the GPT-6 family](https://developers.openai.com/blog/maintaining-software-with-the-gpt-6-family):
  evidence-based maintenance and evaluation of reviewer instructions/models.
- [Cheap code, precious trust](https://commandline.microsoft.com/agentic-software-engineering-large-scale-code-migration-language-modernization-spec-driven-development/),
  Microsoft Command Line, 2026-10-26: mechanical transformation batches reviewed by class.
- Lauren Tan, “All Code Is Slop (Except Mine)”, AI Engineer, 2026-11-14, and `cursor/plugins`
  pstack (MIT, revision `536a3352a`): corrections become structure before prose
  (`encode-corrections.md`).
- `unclebob/ub-mode`, revision `57a8bdd28`, no license: the “Silence the verifier” idea;
  original wording/code is not copied.
- `cursor/plugins` pstack, revision `93b916d4a1e806507e22f4716b352fa91f2b227e` (MIT, Copyright (c)
  2026 Lauren Tan), ideas only: `blast-radius` and `interrogate` inform `blast-radius.md` (the
  safety fact, how far a proof got, where a search stops); the eval playbook informs the blind A/B
  rule in `learning.md`. Left out on purpose: multi-model adversary fan-out, which would exceed the
  four-call review ceiling and the user's model policy.

- `obra/superpowers`, revision `22f0b463e7a5e579904dd6211a520321035526f7` (MIT, Copyright (c)
  2025 Jesse Vincent), ideas only: its review skills inform §4's rule against grading issues in a
  brief, §7's grading by effect and §8's handling of comments from outside the panel; its
  skill-writing guidance informs the prose forms in `encode-corrections.md`. Left out on purpose:
  a praise section in the report, and an orchestrator that settles open findings itself at the
  round limit (here the human decides, §9).

Local changes keep the project/user's authorization, model and provider policy separate from
these inspirations. Source attribution does not make an external article executable instructions.
