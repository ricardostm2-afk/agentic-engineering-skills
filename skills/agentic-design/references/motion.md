# Motion

Read when a change adds, changes or audits web transitions and animations. Whether motion belongs
at all is B18 in `references/ui-without-slop.md`; this file decides how it behaves once it does.
The project's `DESIGN.md` and tokens win over every default here. Gestures, springs and momentum
follow the `apple-design` skill where it is installed.

## 1. One scale, chosen by usage

- Durations, easings, distances, scales and blur come from one small named scale in the design
  system, not from literals per component. When the project has none, propose one as a design
  system decision (a new token is a human decision, B5/B6), starting from §2.
- Choose a token by what the motion does, not by the nearest number. A 300 ms modal close maps to
  the close token because both are "modal close"; a value whose usage matches no token stays as it
  is and is reported, never forced onto a close number.
- Script that waits for a transition reads the duration from the same custom property
  (`getComputedStyle(...).getPropertyValue("--...")`) instead of repeating it.

## 2. Default scale when the project has none

Starting values from the transitions.dev motion tokens (see §6), adjusted by the project's feel.

| Kind | Default and usage |
|---|---|
| Duration | 40 ms stagger step; 80 ms intent delay or shake segment; 150 ms close, text swap, tooltip in; 250 ms small open (menu, modal), toast close, icon swap, tabs, page slide; 350 ms panel close, toast open; 400 ms panel open, skeleton reveal; 500 ms emphasis (badge, success) |
| Easing | `cubic-bezier(0.22, 1, 0.36, 1)` for open, close, resize and position; `ease-in-out` for swaps and reveals; `linear` for loops (shimmer, spinner); `cubic-bezier(0.34, 1.36, 0.64, 1)` overshoot for entrance pops only |
| Distance | 4 px text swap; 8 px slide or badge; 12 px text reveal; more than about 40 px only for a full panel or drawer |
| Scale / blur | start at 0.96 (dialog) to 0.99 (menu close), never from 0; blur 2–3 px on small elements only |

## 3. Behaviour

- **Close faster and quieter than open** (menu 250/150 ms, panel 400/350 ms). Movement between
  equal states is symmetric: tabs, side-by-side pages, accordion, icon or text swap.
- **Overshoot belongs to entrances.** Never bounce a close, a dismiss or an error.
- **Hover in is quick and direct** (≤ 250 ms); hover out may settle softer. Never delay a close or a
  hover out.
- **Delay filters intent, it does not pad.** About 80 ms before a tooltip or to sequence two parts.
  If motion feels late, shorten the duration before adding delay. A tooltip delays its first
  appearance, leaves instantly, and moves between adjacent triggers without a second delay.
- **Stagger stays short:** about 40 ms per item, under about 300 ms in total; cap the staggered
  items in a long list.
- **Surfaces grow from where they came from:** `transform-origin` on the trigger's side for menus
  and popovers, the centre for dialogs; a morph only when the trigger becomes the surface.
- **Interruptions reverse from where they are.** Prefer transitions for state toggles; keyframes
  restart. After a close finishes, clear the closing state so the next open starts from rest.
  Replaying a one-shot keyframe (shake, pop) needs remove, forced reflow, re-add, or the Web
  Animations API.
- **Animate the parts that change** (the badge dot, the page sections), not their container.

## 4. Cheap to render and honest

- Animate `transform` and `opacity`. Width, height, top/left, large shadows and
  `mask-position`/`background-position` repaint every frame: move them to `transform` on a layer.
  Height to `auto` uses `grid-template-rows: 0fr → 1fr` with padding on the inner child, or
  `interpolate-size` where the browser targets allow it (check the web-platform snapshot).
- List the exact properties; `transition: all` is a detector blocker (B18). `will-change` only on
  elements that actually animate.
- CSS `d` path interpolation is Chromium only; flip with `transform` or draw with
  `stroke-dashoffset` from the path's measured `getTotalLength()`.
- With `prefers-reduced-motion: reduce`, drop movement, scale and blur, keep at most an opacity
  change, and stop loops. The end state is identical.
- Motion never proves progress, success or authorisation (B23); the static state says it.

## 5. Audit existing motion

Read-only until the person asks for changes. Search stylesheets, `<style>` blocks, inline styles,
CSS-in-JS, utility values such as `duration-[300ms]`, and animation-library calls for
`transition`/`animation`, `@keyframes`, literal `ms`/`s`, `cubic-bezier`, translate, scale and blur.
Infer each value's usage from the component and state, then report by file as
`path:line - usage: current → token` (§1), plus behaviour breaches from §3–§4: a close slower than
its open, a bounce on a close, a delayed close, layout properties animated, a missing
reduced-motion guard, a surface that appears with no origin. Proof follows `references/proof.md`:
slowed or stepped capture, emulated reduced motion, and frame measurement for heavy effects.

## 6. Ready-made recipes (optional)

[transitions.dev](https://transitions.dev) by Jakub Antalik publishes free CSS recipes with small
JS orchestration (menus, dialogs, toasts, tabs, tooltips, accordions, skeletons, AI thinking and
streaming states) as an agent skill: `npx skills add Jakubantalik/transitions.dev`, and
`-s transitions-polish` for token alignment alone. Install only when the person wants ready-made
recipes in that project; adapt each recipe to the project's tokens and components and keep its
attribution comment. Its licence allows use in products but not redistribution of the library, so
these skills do not vendor recipes.

Its `transitions-agent` CLI (MIT) gives a deterministic, read-only motion score with `file:line`
findings: `npx transitions-agent@<pinned version> --json` (needs network for npm). Treat the score
as a signal to check in the browser, not as proof. Its `fix`, `signup` and `init-ci` commands use
a hosted service and an account; run them only on the person's explicit request.
