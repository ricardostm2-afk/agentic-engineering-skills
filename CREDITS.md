# Credits and sources

These skills stand on other people's work. This file says what came from where, in our own words, with
links. **Copied or adapted text keeps its licence in the skill folder it lives in; ideas taken from
articles are rewritten, not quoted.** The machine-readable inventory of the adapted files (upstream
revision, SHA-256 of source and result) is [UPSTREAMS.json](UPSTREAMS.json); `tests/upstreams.test.mjs`
checks it. For `agentic-fix` and `agentic-implement` it lists only the files adapted from the upstream
(marked `"coverage": "partial"`); the rest of those two skills is original.

## Repositories whose material is adapted (licences preserved)

| Source | Revision | Licence | Used in |
|---|---|---|---|
| [mattpocock/skills](https://github.com/mattpocock/skills) | `49dd158d1076134a641b33efb035946536778336` | MIT, Copyright (c) 2026 Matt Pocock | `agentic-architecture` (from `improve-codebase-architecture`, `codebase-design` and `grilling`: deep modules, the shared vocabulary, the report, the grill), `agentic-fix` (the red-first diagnosis loop from `diagnosing-bugs` and `tdd`), `agentic-implement` (the test-first discipline and mocking guidance from `tdd`). Licence texts: `skills/agentic-architecture/licenses/LICENSE`, `skills/agentic-fix/licenses/LICENSE-mattpocock-skills`, `skills/agentic-implement/licenses/LICENSE-mattpocock-skills` |
| [morluto/rea](https://github.com/morluto/rea) | `559af3d3ff4b0236d468e80788c82d5a85b102da` | MIT, Copyright (c) 2026 morluto | `agentic-ci-audit` (from `rea-ci-tests-audit`, with its measurement reference kept as is), `agentic-tool-design` (from `rea-tool-design` and a selection of `docs/tool-design.md`), `agentic-analysis-optimization` (from `rea-analysis-optimization`, with its measured case study as a historical example). Licence text in each skill's `licenses/LICENSE`. The adaptations drop REA's own commands, providers and contribution rules; none of these skills needs REA installed |

## Links only (no code copied)

| Source | Revision | Licence | Used in |
|---|---|---|---|
| [uiverse-io/galaxy](https://github.com/uiverse-io/galaxy) | `adbd2adde0a299a3956ea288fb444ec01891ca41` | MIT, Copyright (c) 2023 Uiverse.io | `agentic-design/references/mechanisms.md`: 34 interaction mechanisms from the gallery, rewritten as principles in our words, each linking to the example it was read from. The licence text is kept in `skills/agentic-design/licenses/LICENSE-uiverse-galaxy` (verified against the file at that commit). The linked examples have known defects, listed in the file |

## Ideas from other sources (nothing copied)

| Source | What we took, in our words | Used in |
|---|---|---|
| [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills), revision `2c606141936f1eeef17fa3043a72095b4765b9c2` | think before writing, simplicity, surgical changes, a success criterion you can verify. It declares MIT in its plugin manifest but ships no licence file at that revision, so nothing is copied and no licence text is bundled | `agentic-implement`, `agentic-fix` |
| Anthropic, [How the Claude Code team does code review](https://claude.dev/blog/solving-code-review-at-anthropic/) | layers of verification and review by agents; flag the class of a defect; fresh-context review; `Tested/Risk/How to undo` in the commit; what escaped becomes an evaluation case | `agentic-code-review`, `agentic-fix`, `agentic-feature` |
| Anthropic, [Rethinking Claude Code best practices](https://claude.dev/blog/rethinking-claude-code-best-practices/) (2026-12-16) | sort hard rules by whether a mistake can be undone; deny rules and their limits; one check script and a Stop hook that sends the agent back on failure; audit the gate itself; sweep recent merged PRs for recurring problems | `agentic-project`, `agentic-ci-audit`, `agentic-code-review` |
| Anthropic, [How the Claude Code team uses Artifacts](https://claude.com/resources/articles/how-the-claude-code-team-uses-artifacts) (2026-12-16) | decide whether a page is ephemeral or living before building it; revisions keep one link; a living page has an owner, a refresh path and a visible last-refresh time; a review brief that introduces a change from first principles; one decision page for a wide set of open choices; keep a format that earned reuse as guidance | `agentic-project`, `agentic-code-review`, `agentic-feature` |
| OpenAI, [Maintaining software with the GPT-6 family](https://developers.openai.com/blog/maintaining-software-with-the-gpt-6-family) | maintenance with evidence from several sources, indirect uses, safeguards that escalate to the human, evaluating models and instructions | `agentic-code-review`, `agentic-fix` |
| Microsoft Command Line, [Cheap code, precious trust: Code modernization at scale](https://commandline.microsoft.com/agentic-software-engineering-large-scale-code-migration-language-modernization-spec-driven-development/) (2026-10-26) | review a mechanical change by class instead of file by file; a differential test to prove a refactor behaves the same | `agentic-code-review`, `agentic-implement`, `agentic-architecture` |
| [unclebob/ub-mode](https://github.com/unclebob/ub-mode) by Robert C. Martin, revision `57a8bdd28` (no licence file, so only the ideas were read) | pin the behaviour before changing the structure; look in the added lines of a diff for what silences the type checker or the linter | `agentic-implement`, `agentic-code-review` |
| [githubnext/pdd-kit](https://github.com/githubnext/pdd-kit), revision `d62d673ed8e1117fd4f76e02dd7dfb96e3ac953f` (MIT, Copyright GitHub, Inc.; its `specreview` skill Apache-2.0) | check a rule before trusting it, with deliberately wrong versions; test the order of events; a mock is an unchecked claim; a connected caller can pass the wrong value; pair a refusal with a case that must succeed; run one case through every option; green means the required run started. The provers are not used | `agentic-implement`, `agentic-feature`, `agentic-project` |
| [github/spec-kit](https://github.com/github/spec-kit) (MIT) | the spec-driven workflow `agentic-project` and `agentic-feature` can use when it is installed (v1.2.0); not bundled | `agentic-project`, `agentic-feature` |
| Web platform facts | the dated snapshots `agentic-design/references/web-platform-2026-10.md` and `agentic-feature/references/snapshot-2026-10.md` summarize [web.dev Baseline](https://web.dev/baseline), [webstatus.dev](https://webstatus.dev), MDN, W3C WCAG 2.2, the Interop project and the release notes of React, Next.js, Vite and TypeScript, with the dates they were read; they say when to stop trusting them | `agentic-design`, `agentic-feature` |

## Fetched at run time (not bundled)

- The visual report of `agentic-architecture` loads Tailwind (`cdn.tailwindcss.com`) and Mermaid
  (`cdn.jsdelivr.net/npm/mermaid@11`) from public CDNs when you open it.
- The board page in `agentic-project/assets/board/board.html` imports IBM Plex from Google Fonts.
- The page that `agentic-explain` generates loads two libraries from jsDelivr (`cdn.jsdelivr.net`) when you
  open it, with no copy in this repository: `3d-force-graph` 1.80.1, by vasturiano
  ([vasturiano/3d-force-graph](https://github.com/vasturiano/3d-force-graph)), MIT; and `three` 0.186.1, by the
  three.js authors ([mrdoob/three.js](https://github.com/mrdoob/three.js)), MIT.

## Optional companion skills (not included)

`impeccable` ([pbakaus/impeccable](https://github.com/pbakaus/impeccable), Apache-2.0), `apple-design`
([emilkowalski/skills](https://github.com/emilkowalski/skills), MIT), `reverse-engineer-anything`
([morluto/rea](https://github.com/morluto/rea), MIT) and `voicestudio`
([debpalash/VoiceStudio](https://github.com/debpalash/VoiceStudio), AGPL-3.0-only). They are not part of this
repository; install them from their sources under their own licences.

## Everything else

The method, the prompts, the templates, the scripts and the tests not listed above are original and
released under the [MIT licence](LICENSE), Copyright (c) 2026 agentic-skills contributors.
