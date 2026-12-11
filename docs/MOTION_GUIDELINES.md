# Motion guidelines

Decided 2026-12-11. This is the motion system for the client app's two redesigned surfaces, the
landing page (`/`) and the learner dashboard (the `(app)` shell, `/dashboard` first), and for
the shared overlays in `packages/ui`. Tokens and the utility table live in `DESIGN-SYSTEM.md` →
Motion; the landing's two authored moments are described in `DESIGN.md` → Motion. This file is
the reasoning and the rules for adding more.

## Direction

Premium developer platform, CodeMentor orange. Motion is quiet, quick and exact, the way
Linear or Vercel move: it explains what changed, where something came from, or what to look at
next. It never decorates.

The two surfaces move differently on purpose:

| | Landing (Persuade) | Dashboard (Operate) |
|---|---|---|
| Job | Tell the product's story as the visitor scrolls | Confirm actions and explain state changes |
| Signature | The hero capture turning toward the reader; the learning loop drawing itself | Progress ticks passing like tests; one sliding indicator for "you are here" |
| Scroll | Scroll-linked showcase, reveals once, light parallax on captures | None. No scroll reveals and no parallax |
| Timing | Reveals 700 ms; headings and focal moments up to 1.4 s | Feedback 120–180 ms, state 240 ms, values 600–900 ms |

## Stack

- **CSS first.** Transitions and keyframes carry hover, press, reveals, draws, the page
  enter and every overlay. Most motion needs no script and plays before hydration.
- **Motion** (`motion` 15, imported from `motion/react`) only where CSS cannot do the job:
  - the scroll-linked showcase (`useScroll`, `useTransform`, `useSpring`);
  - parallax (`useScroll` on a target);
  - list enter, exit and reflow (`AnimatePresence`, `layout`);
  - cross-fades between states (`AnimatePresence mode="wait"`);
  - counters (`animate()`).

  Version 15 loads its layout code the first time a component needs it. The landing imports
  only Motion's scroll hooks, and its billing pill slides in CSS: using `layoutId` there pulled
  the layout code into the landing and cost about 48KB gzip. `MotionProvider` sits in the `(app)`
  layout, not the root layout, for the same reason.
- **IntersectionObserver** for reveal-once, in `<Reveal>`.
- **Not used.** GSAP adds nothing here that Motion and CSS cannot do. Lenis was left out on
  purpose: it would take over the wheel, and the brief rules out scroll hijacking. Anchor links
  use native `scroll-behavior: smooth` with `scroll-margin-top`.

## Primitives (`apps/client/src/components/motion/`)

| Primitive | Use | Notes |
|---|---|---|
| `tokens.ts` | `DURATION`, `EASE`, `SPRING`, `STAGGER` | Mirrors the CSS custom properties in `globals.css`. Change both together |
| `MotionProvider` | App-shell `MotionConfig` | `reducedMotion="user"` and the default arrival transition. Mounted in `app/(app)/layout.tsx` |
| `Reveal` | Reveal once on scroll (landing only) | Variants: `up`, `fade`, `scale`, `mask`, `stagger`, `stagger-x`. A surface may define its own (`loop`, `ladder`) |
| `Parallax` | A capture drifting ±`distance/2` px against the scroll | Only at 900 px and wider, with motion allowed. Writes the transform directly, never through React state |
| `AnimatedCounter` | A number counting to its value | Counts from 0 the first time, then from the old value. Re-renders with the same value do nothing. Screen readers read a hidden final copy |
| `AnimatedCheck` | A success ring and tick that draw themselves | Only for an outcome the server confirmed |
| `useMediaQuery` | Media query as state | Returns `false` on the server and during hydration, so markup never mismatches |

Surface-specific motion stays with its surface. `features/landing/showcase.tsx` holds the hero
plane, and `landing.module.css` holds the loop, ladder, pricing and FAQ motion.

## Rules

1. **Purpose or nothing.** Every animation does one of these jobs:
   - acknowledges an action;
   - explains a change;
   - shows where something came from;
   - points at what to do next;
   - tells the landing's story.

   If removing it loses nothing, remove it.
2. **Content is visible without motion.** The server renders everything visible. `<Reveal>`
   hides only blocks that are still below the fold after hydration, so a failed script, a
   printout or a search crawler sees the whole page. Never ship `initial={{ opacity: 0 }}` on
   server-rendered content.
3. **Reveal once.** Scrolling back up never hides anything again. Only the hero showcase is
   scroll-*linked* (it reverses), because there the scroll position is the meaning.
4. **No waiting.** Entrances never block input: the hero's buttons take clicks from the first
   frame. The dashboard's bands finish within 250 ms. Exits are shorter than entrances
   (180 ms). Nothing adds a fake loading delay.
5. **Transform and opacity first.** Also allowed:
   - `clip-path` for heading wipes;
   - `stroke-dashoffset` for drawn lines;
   - `background-size` for drawn rules;
   - grid rows for disclosure;
   - one bounded `blur(4px)` on the assistant capture swap.

   Never animate `top`, `left`, margins or `width` in content. The two exceptions are the
   sidebar width, which is layout by nature, and the indicators, which move by transform.
6. **No React state per frame.** Scroll-linked and counting work writes to the DOM through refs
   or Motion values.
7. **Hover keeps the hovered thing still.** A card or row never lifts or scales (lint enforces
   this for `hover:` utilities). A child may move inside the card's own clipped frame:
   - the picture eases closer (`.media-zoom`, 1.04 in the app shell, 1.06 on the landing);
   - a trailing arrow leans 3 px toward where the link goes (`.nudge`).
8. **Press is 0.97–0.98 scale.** It releases on the same curve. Disabled buttons do not press.
9. **One indicator, not two blinking states.** A selected tab or the current page shows one
   shared background that slides: `SegmentedTabs`, `AppSidebar`, the landing billing pill. The
   first two are measured and moved by transform; the pill is CSS (`data-cycle`).
   Until it is measured (server render), the selected item paints its own background.
10. **Overlays enter and exit.** `usePresence` keeps a drawer, modal or toast mounted for its
    180 ms exit and makes it `inert` meanwhile. A backdrop fades its colour, never its
    opacity: fading the opacity would fade the panel inside it.
11. **Confirmed, then celebrated.** Success motion plays after the server answers. The AI Coach
    check draws only after an apply succeeds; nothing animates optimistically.
12. **No loops without a reason.** The only infinite animations are:
    - the loading spinner;
    - the skeleton pulse;
    - Codey's greeting on the dashboard, a user decision recorded in `DESIGN-SYSTEM.md`.

    Nothing pulses on the recommended plan.
13. **Don't animate every icon.** Icons move only as part of a control's feedback: the arrow
    nudge, the FAQ plus turning into ×, the loading spinner.

## Timing and easing

| Token (CSS / TS) | Value | Use |
|---|---|---|
| `--duration-fast` / `DURATION.instant` | 120 ms | Press, hover, arrow nudge |
| `--duration-base` / `DURATION.fast` | 180 ms | Tab content swap, exits |
| `--duration-normal` / `DURATION.base` | 240 ms | Route enter, indicators, overlays, list moves |
| `--duration-reveal` / `DURATION.reveal` | 700 ms | Landing scroll reveal |
| `DURATION.value` | 900 ms | Counters |
| `--stagger` / `STAGGER.step` | 60 ms | Siblings, capped at `--stagger-max` (420 ms) |
| `--ease-out-expo` / `EASE.out` | `cubic-bezier(0.16, 1, 0.3, 1)` | Every arrival |
| `--ease-standard` / `EASE.standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | Colour changes and exits |
| `SPRING.layout` | stiffness 520, damping 46 | Layout moves: no visible overshoot |
| `SPRING.scroll` | stiffness 170, damping 34 | Smoothing behind the scroll-linked showcase |

There are no bounce or elastic curves anywhere.

## Reduced motion

With `prefers-reduced-motion: reduce`:

- **Off:** spatial movement. This covers the showcase turn and parallax, reveals (nothing is
  hidden), staggers, the loop draw, the page enter, the dashboard rises, the bar and tick
  growth, the counters (they show their value at once), the hover zoom and nudge, and the
  sidebar width transition.
- **Kept:** opacity and colour that carry meaning:
  - the navbar's surface change;
  - overlay exits, which fade instead of sliding;
  - the backdrop fade.
- **How:** `MotionConfig reducedMotion="user"` handles the Motion components, and CSS handles
  the rest with `@media (prefers-reduced-motion: reduce)` blocks next to the rules they
  disable.

## Performance

Measured 2026-12-11 with Playwright against `next start` (production builds of `HEAD` before
and of this work after), in headless Chrome with the cache disabled. Each figure is the median
of 3 runs, at 1440×900; 390×844 gave the same results.

| Landing | Before | After |
|---|---|---|
| JavaScript, gzip on the wire | 412.4 KB | 431.9 KB (+19.5 KB) |
| Hero fully visible (headline and capture ≥95% opaque) | 646 ms | 654 ms |
| LCP | 56–76 ms (H1) | 60–80 ms (H1, then the capture) |
| CLS | 0 | 0 |
| Scroll frame p95 (120px per frame, down and back up) | 16.7 ms | 16.8 ms, no frame over 33 ms |

Two rules came out of measuring:
- **Keep the headline painted.** Chrome's LCP ignores an element painted at opacity 0. When the
  headline faded in fully clipped and the capture started transparent, some loads reported no
  LCP at all. The headline therefore never fades: it starts with its top 45% visible and wipes
  open.
- **Keep layout animation out of the landing** (see Stack).

The landing must stay at CLS 0 and must not drop scroll frames.

## Checking motion work

1. Look at it, don't assume it. Capture frames during the motion, not only before and after.
   Do it at 1440×900, 768×1024 and 390×844, and once with reduced motion.
2. Scroll down **and back up**. Nothing should reappear, flicker or hide.
3. Use the keyboard: tabs move with the arrows, focus rings stay visible, and an `inert` overlay
   that is leaving cannot be clicked.
4. Make sure no counter or `sr-only` copy grows the document. An absolutely positioned child
   needs a positioned ancestor inside the scroll container (see `AnimatedCounter`).
