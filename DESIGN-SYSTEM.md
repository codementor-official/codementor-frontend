# CodeMentor Design System

**The single source of truth for the design system** — tokens, components, and the rules every
page follows. Five overlapping documents used to describe this system and contradict each other;
they were merged into this file and deleted.

- Page-level application: `docs/PAGE_GUIDELINES.md`
- Component props and gaps: `docs/COMPONENT_SPECIFICATION.md`
- Why the rules exist: `docs/PROJECT_DESIGN_PRINCIPLES.md`, `docs/UI_AUDIT_AND_PLAN.md`
- Enforcement: `packages/eslint-config`

Extracted from the CodeForge mockup (`mock.html`). Single-accent palette: neutral (navy/gray) + one orange accent. `accent`, `success`, and `ai` semantic tokens all alias navy; `danger` aliases primary orange — there are only two hues in the whole UI.

## Page shell — the structure every page has

Every route under `(app)` renders exactly this, in this order:

```
Breadcrumb      rendered by the shell, derived from route-meta.ts — never by the page
PageHeader      title · subtitle? · actions?   ← the only component that emits an <h1>
StatStrip?      at most one, ≤64px tall, real numbers only
<content>       fills the width the shell gives it
```

Rules:

- **No page renders its own `<header>`** or an `<h1>` outside `PageHeader`.
- **A page's loading state uses the same header components as its loaded state.** A page that
  swaps header component while data loads visibly changes shape — that is a bug.
- **No page sets `max-w-*` on its root.** Width is the shell's job (`--container-wide`). The one
  permitted clamp is `max-w-[72ch]` on prose — article body, lesson text, long descriptions.
  Data, grids, and tables never clamp.
- **Never hand-roll a back link.** `← Quay lại X` hardcodes a destination the user may not have
  come from. Back is the previous crumb.

## Layout — orientation and density

> **Grid** when items are comparable and the user is choosing between them.
> **List / table** when items are scannable and the user is looking for one.

- Browse grids: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5`,
  `gap-4`.
- Dense lists: hairline-divided rows, no gap between them.
- **Horizontal scroll strips are banned in the app shell.** They clip content on exactly the
  screens that have room to show it, and they are not keyboard-reachable. Chips and filters
  **wrap**; card lists become grids.
- One filter mechanism per page: `FilterBar` (search + selects + mobile sheet), plus at most one
  `SegmentedTabs` row. Not three stacked filter surfaces.

## Stats — a strip, not a wall

- `StatStrip`: one horizontal row of `label + value` pairs, hairline-separated. No card, no icon,
  no illustration. **≤64px tall.** Wraps on mobile.
- **At most one per page**, directly under `PageHeader`.
- A number earns a place only if it is (a) computed from real data and (b) something the user
  would act on. Hardcoded figures get deleted, not styled.
- Per-entity metadata belongs **on the entity's card** — a course's chapter count goes on the
  course card, not into a page-level tile.
- Right rails cap at **2 cards**, each containing an action or a deadline. A rail is not a place
  to put widgets that had nowhere else to go.
- Any widget appearing on two pages is extracted once and reused — never re-marked-up.

## Dashboard (`/dashboard`) — the one page with its own top

Redesigned 2026-12-11 ("action-first"). Screenshots before and after: `apps/client/design/dashboard/`.

- **The page has no `PageHeader`.** Its top is `DashboardHero`, which renders the page's only `<h1>`
  (the greeting). This is a deliberate exception to "Page shell": the greeting, Codey and the next
  action are one unit. The loading skeleton has the hero's shape; the error state falls back to
  `PageHeader`.
- **Surfaces are raised, not outlined.** Every dashboard card is `bg-surface shadow-raised`: a
  hairline ring plus a soft drop (`--shadow-raised`, defined for light and dark) instead of a hard
  `border-border`. Dividers inside a card are `border-border-soft`. Link cards answer hover with
  an orange ring (`hover:ring-1 hover:ring-primary/35`); rows answer with `hover:bg-border-soft/70`,
  because `bg-bg` is white in light mode and a `hover:bg-bg` row on a white card shows nothing.
  In dark, Codey's bubble steps up to `bg-border-soft` so it does not vanish into the hero.
- **Hero = a plain surface.** `bg-surface shadow-raised`, navy text. A full
  `#FD6E01` fill, an `ink-fixed` console and a `primary-tint` cream wash were all tried on
  2026-12-11 and rejected by the user (glaring, heavy, then "màu trắng thôi"). Orange on the hero
  is only the one button (`bg-primary-active text-on-ink`, 5.2:1), the active days and the
  progress ticks. Codey speaks from a bordered, lifted bubble. There is no `StatStrip` on this
  page; the four running totals live in the hero.
- Off the hero, progress ticks and chart bars are `primary`; today's bar and an overdue deadline
  are `primary-active`. The selected `SegmentedTabs` option is re-coloured to `primary-active` on
  this page only (`ORANGE_TABS`: the sliding indicator and the selected label), the shared
  control is unchanged.
- **Secondary sections** load apart from the plan (`loadDashboardExtras`), each failing on its
  own: certificates (earned, plus enrolments at ≥70% without one), study groups (3 cards with
  their cover and the unread total; hidden when the learner has none), saved articles beside the
  suggestions.
- **Codey's opening line** follows the learner's clock and today's activity (`codeyGreeting`):
  praise if they already studied, a streak nudge after 18:00 if not, a sleepy face after 22:00.
- **Codey greets the learner** (user decision 2026-12-11): the sprite plays as a loop like a GIF
  (`.codey-greet` + `.codey-bob` in `globals.css`), zoomed into its cell. `--codey-mood` picks the
  face for the moment (a question when the next action is overdue). Reduced motion shows one still
  frame.
- **Tick track** (`TickTrack`) is the dashboard's progress: a row of tests filled as they pass,
  in `primary`. A topic with 8 problems shows 8 ticks. Newly filled ticks pass one after another
  (`animate-tick-pass`), so a refresh animates only the tests that just passed.
- **Motion** (2026-12-11, `docs/MOTION_GUIDELINES.md`): functional only, no scroll effects.
  - The three bands rise in order after the skeleton (`animate-rise`).
  - The totals count to their values (`AnimatedCounter`), and the week bars grow from the
    baseline.
  - The next-action bubble re-enters when the action changes.
  - The plan list animates additions, removals and reordering (`AnimatePresence` + `layout`).
  - The AI Coach card cross-fades between loading, insight and empty. Its "Đang áp dụng" status
    draws a check only after the server confirms an apply.
- **The plan is a ladder** (`DashboardPlanList`): group assignments, applied AI Coach steps, and
  courses or roadmaps in progress in one ordered list of nodes, each naming its kind. Assignments
  are deduplicated by id (several share one link), everything else by href.
- Below the hero, at ≥1280px: main column (plan, study groups, then activity) and a 320px rail
  (AI Coach, certificates, practice topics, recent milestones). `grid-rows-[auto_1fr]` keeps the rail's extra height out of
  the first row, and the chart grows to `h-64` there so both columns end together. Stacked, the
  rail sits between the plan and the activity.
- Every plan item and the next action show a 16:9 picture (`ActionThumb`): the item's own cover,
  else the catalogue's default for its kind (`lib/cover-fallback.ts`: roadmaps by field,
  `course-fallback.svg`, and `exercise-fallback.svg` for code exercises and group assignments,
  drawn 2026-12-11 in the same unDraw palette). AI Coach steps take the default of what they link
  to. Suggestions are cards with a 16:9 banner: courses are looked up in the catalogue for their
  own cover (as on /explore), roadmaps take the field illustration, exercises the exercise one.
- The four hero totals carry a still pose of Codey on a `bg-primary-tint` tile (at the laptop,
  reading, celebrating, on a rocket) instead of icons, which the user found plain. Each sprite
  cell places Codey differently, so `POSE_OFFSET` re-centres every pose. Milestones keep
  the plain glyph.

## Interaction

- Hover and focus are a **border or background delta** on the hovered element. Nothing else.
- Transition: `transition-colors duration-150`.
- **No `translate`, no `scale`, no hover shadow on the hovered element.** Shadow is reserved for
  genuinely overlaid content (dropdowns, modals). Lint enforces it for `hover:` utilities.
- Two child motions are allowed, because the card itself stays still (2026-12-11):
  - `.media-zoom`: a cover eases to 1.04 inside its own clipped frame.
  - `.nudge`: a trailing arrow leans 3px toward where the link goes.

  Both also answer keyboard focus.
- **Press** is the one scale: `Button` and the dashboard's primary action go to `scale(0.98)`
  on `:active` and release on the same curve.
### Focus is handled once, in `globals.css`

A base rule gives every `a[href]`, `button`, `summary`, `[role="button"]`, `[role="tab"]`,
`input`, `select`, and `textarea` a 2px primary outline on `:focus-visible`. **Do not add a focus
ring to a component** — it is already there, including on components that do not exist yet.

- The selector is wrapped in `:where()`, so its specificity is zero. A component that genuinely
  needs a different treatment still wins by declaring its own. `ProblemRow` does: it sits inside
  an `overflow-hidden` Card that would clip an outline, so it uses an inset ring instead.
- **Never write `outline-none`.** A bare `outline-none` removes the outline in *every* state
  including keyboard focus, and being a utility class it outranks the base rule. Four shared
  controls in `packages/ui` had it and silently suppressed focus in all three apps.
- Primary, not ink: the ring has to stay visible on the ink-filled bands (`bg-navy`,
  `bg-ink-fixed`) as well as on light surfaces.
- Verified by tabbing the rendered page, not by reading source — `:focus-visible` does not match
  a scripted `element.focus()`, so a source grep or a JS-driven check will both lie.

## Colors

| Token | Value | Use |
|---|---|---|
| `--color-bg` | `#F8FAFC` | Page background |
| `--color-surface` | `#FFFFFF` | Cards, panels, inputs |
| `--color-border` | `#E5E7EB` | Default 1px borders |
| `--color-border-soft` | `#F3F4F6` | Dividers, subtle fills, tint backgrounds |
| `--color-navy` | `#1F2937` | Primary text color, dark surfaces (headers, hero banners), neutral badges |
| `--color-text` | `#374151` | Body text |
| `--color-text-muted` | `#6B7280` | Secondary text |
| `--color-text-faint` | `#9CA3AF` | Placeholder / least-important text |
| `--color-primary` | `#EA580C` | Accent orange — CTAs, active states, danger |
| `--color-primary-hover` | `#DC4F09` | Hover state of primary |
| `--color-primary-tint` | `#FFF7ED` | Orange-tinted background (badges, banners) |
| `--color-brown` | `#78350F` | "Owner/Chủ nhóm" role badge |
| `--color-brown-tint` | `#FAF0E6` | Brown-tinted background |

Semantic aliases (map straight to the tokens above, do not add new hues):

| Semantic | Aliases |
|---|---|
| `accent`, `success`, `ai` | `navy` / `border-soft` (tint) |
| `danger` | `primary` / `primary-tint` (tint) |

## Dark mode

Dark mode is a **token flip**, not a set of `dark:` variants. Around 1850 of the app's
~2000 colour usages already resolve through the semantic tokens above, so redefining those
tokens under `.dark` converts most of the UI with no component changes at all. Reach for a
`dark:` utility only when a value genuinely cannot be expressed as a token.

The `.dark` block lives **outside** `@theme` in `globals.css`. Tailwind v4 emits theme
variables into a layer, and unlayered rules outrank layered ones, so the overrides win
without `!important`.

| Token | Light | Dark | Note |
|---|---|---|---|
| `--color-bg` | `#FFFFFF` | `#0F0F11` | Page |
| `--color-surface` | `#FFFFFF` | `#18181B` | Cards — **lighter** than `bg`; elevation inverts |
| `--color-border` | `#E5E7EB` | `#2E2E33` | |
| `--color-border-soft` | `#F3F4F6` | `#232327` | |
| `--color-ink` / `navy` | `#18181B` | `#F4F4F5` | Foreground ink — inverts |
| `--color-on-ink` | `#FFFFFF` | `#18181B` | Text **on** an ink fill — inverts the other way |
| `--color-text` | `#374151` | `#D4D4D8` | |
| `--color-text-muted` | `#6B7280` | `#A1A1AA` | |
| `--color-text-faint` | `#9CA3AF` | `#71717A` | |
| `--color-primary` | `#EA580C` | `#FB923C` | Same hue ramp, lighter step |
| `--color-primary-hover` | `#DC4F09` | `#FDBA74` | |
| `--color-primary-active` | `#C2410C` | `#F97316` | |
| `--color-primary-tint` | `#FFF7ED` | `#2A1A0E` | A tint is a **dark** wash in dark mode |
| `--color-brown` | `#78350F` | `#FCD9B6` | |
| `--color-brown-tint` | `#FAF0E6` | `#2E2015` | |
| `--color-ink-fixed` | `#18181B` | `#18181B` | **Never flips** |
| `--color-primary-fixed` | `#EA580C` | `#EA580C` | **Never flips** |

### The three rules the values follow

1. **Elevation inverts.** Light mode puts a white card on a grey page; dark mode puts a
   lighter card on a darker page. `surface` must always sit a step above `bg`.
2. **Orange lightens.** `#EA580C` on near-black is ~3.5:1 — below AA for text. The dark
   steps move **up the same hue ramp**; they are not a second hue, so the two-hue rule holds.
3. **A fill and its text invert in opposite directions.** This is why `--color-on-ink` exists.

### `on-ink` — the one thing to get right

`navy` is read 408× as `text-navy` but 65× as `bg-navy`. A single token cannot serve both:
flipping it turns a `bg-navy text-white` avatar into white-on-white. So ink inverts as the
**foreground**, and anything filled with it pairs `text-on-ink`.

```
✗ <span className="bg-navy text-white">        invisible in dark mode
✓ <span className="bg-navy text-on-ink">       inverts to dark-on-light
```

Primary buttons take `text-on-ink` too: white on the lighter dark-mode orange is 2.1:1.

`text-white` is still correct on surfaces that are dark in **both** themes — the landing
hero, the solve workspace panes. Those don't invert, so nothing there changes.

### What must not flip

Use `ink-fixed` / `primary-fixed` for surfaces whose darkness is the point, not a
consequence of the theme:

- **Code blocks** (`.rich-text pre`, submission source, article snippets) — code is read on a
  dark surface here, matching the Monaco panes.
- **Decorative brand tiles** (the practice collection cards) — their gradients would
  otherwise run light-to-orange beneath white text.
- **Modal scrims and media letterboxes** (`bg-ink-fixed/50` behind a drawer, the dark mat behind
  a video or a preview image) — a scrim that inverts is a white sheet over a dark page.

`apps/lecturer` and `apps/admin` build on the shadcn-shaped token set in `packages/ui/src/theme.css`
rather than client's, and used to define neither of these. Both now declare `--color-ink-fixed` and
`--text-2xs` in their own `@theme inline` block, with client's values. That is not decoration: the
eslint rules that reject `bg-black` and `text-[11px]` name these as the replacement, so before they
existed the only way to write a scrim or an 11px label in those apps was the literal the rule bans.
A token the linter demands has to exist everywhere the linter runs.

### Preference and application

`useThemeStore` (`lib/store/theme-store.ts`) persists `light | dark | system` and stamps
`.dark` on `<html>`. `ThemeScript` applies the stored value inline in `<head>` before first
paint — without it every load flashes light before hydration. `useResolvedTheme()` returns
the concrete `light | dark` for code that can't use CSS, notably **Monaco**, which ships its
own themes and must be handed `vs` or `vs-dark` explicitly.

## Typography

- **UI font:** Inter, weights 400/500/600/700/800.
- **Monospace font:** Roboto Mono, weights 400/500/600/700 — used for code blocks, tile initials/icons, and numeric stats.
- Headings: `700` weight. Body: `400`. Labels/badges: `500–700` at `10.5–13px`.

## Radius

Deliberately squarer than the mockup — the mockup pills every control (`999px`); this build caps at `12px` and defaults form controls to `8px`.

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | `4px` | Small tags/chips |
| `--radius-sm` | `6px` | Badges, difficulty pills, status labels |
| `--radius-md` | `8px` | Buttons, inputs, textareas — component default |
| `--radius-lg` | `10px` | Cards, list rows, stat widgets |
| `--radius-xl` | `12px` | Large panels, hero banners, modals |
| `50%` / `rounded-full` (Tailwind builtin) | — | Avatars, icon circles, dots — never use the scale above for circles |

## Spacing

Tighter than the mockup's generous whitespace — sections should sit close enough to read as one continuous page, not isolated blocks.

- Section vertical padding: `py-10`–`py-14` (mockup used `py-16`–`py-24`).
- Gap between stacked sections: `0` (adjacent `border-t`/`border-b` do the separating) instead of large margins.
- Card/grid gaps: `gap-4`–`gap-5` (mockup used `gap-6`–`gap-7`).
- Page content padding ((app) shell `<main>`): `p-5`.

## Shadows

- Card: `0 1px 2px rgba(15,23,42,.06)`
- Dropdown/menu: `0 8px 24px rgba(0,0,0,.25)`
- Modal: `0 24px 60px rgba(0,0,0,.35)`

## Borders

- Default border: `1px solid var(--color-border)`.
- Soft internal divider: `1px solid var(--color-border-soft)`.
- Active/selected state: `1.5px solid var(--color-primary)` or `var(--color-navy)`.

## Icons

The full standard is in `.interface-design/system.md`. In short:

- **Places and things** use the CodeMentor glyphs in `@codementor/ui/icons`: navigation, page identity, domain objects, and the named assistants Codey, Tutor, Lecter and Coach.
- **Actions and states** use Phosphor at regular weight, imported from `@phosphor-icons/react/ssr`.
- Both families share one grammar: a 24-unit grid, a 1.5-unit round stroke, `currentColor` and no fills.
- Every glyph carries one accent detail in orange at all times (`--icon-accent`: `#EA580C` light, `#FB923C` dark, `#FD6E01` on the landing). The current state is shown by the outline, background and weight, not by the accent. Never colour a whole icon orange.
- Use the same symbol for a course, roadmap or workspace in navigation and in content.
- No emoji or Unicode symbols stand in for icons.

## Icon sizes

| Token | Value | Use |
|---|---|---|
| `--icon-xs` | `14px` | Inline with `text-xs` |
| `--icon-sm` | `16px` | Inline with `text-sm` — the default |
| `--icon-md` | `20px` | Buttons, standalone controls |
| `--icon-lg` | `24px` | Feature tiles, empty states |

## Component heights

| Token | Value |
|---|---|
| `--h-input-sm` / `--h-button-sm` | `32px` |
| `--h-input-md` / `--h-button-md` | `40px` |
| `--h-topbar` | `56px` |
| `--h-tile-row` | `36px` |
| `--h-tile-card` | `64px` |

| Button / input size | Height | Padding (x) | Font |
|---|---|---|---|
| `sm` | 32px | 12px | `--text-xs` |
| `md` | 40px | 16px | `--text-sm` |

## Z-index

Named layers, so a new component cannot pick a value that collides with an existing one.

| Token | Value | Use |
|---|---|---|
| `--z-dropdown` | 20 | Inline dropdowns and popovers |
| `--z-sheet` | 40 | Mobile filter bottom sheet |
| `--z-overlay` | 100 | Full-screen click-away backdrops |
| `--z-modal` | 150 | Centered modals |

## Motion

Full reasoning, the primitives and the rules for adding motion are in
`docs/MOTION_GUIDELINES.md`. The app shell's motion is **functional**: it confirms an action,
explains a change or shows where something went. It never decorates, and it never reacts to
scroll. That belongs to the landing page (`DESIGN.md` → Motion).

| Token | Value | Use |
|---|---|---|
| `--duration-fast` | `120ms` | Hover colour/border delta, press, arrow nudge |
| `--duration-base` | `180ms` | Tab content swap, overlay exits |
| `--duration-normal` | `240ms` | Route enter, sliding indicators, overlays, list moves |
| `--duration-reveal` | `700ms` | Landing scroll reveal only |
| `--stagger` / `--stagger-max` | `60ms` / `420ms` | Sibling stagger and its cap |
| `--ease-standard` | `cubic-bezier(0.4, 0, 0.2, 1)` | Colour/border deltas and exits. No bounce, no elastic |
| `--ease-out-expo` | `cubic-bezier(0.16, 1, 0.3, 1)` | Arrivals: overlays, panels, fills, reveals |

The same values exist for Motion in `apps/client/src/components/motion/tokens.ts`; change both
together.

**Motion explains a state change.** The vocabulary is closed:

| Utility / primitive | What it explains |
|---|---|
| `animate-backdrop-in` + `animate-modal-in` / `animate-drawer-in` / `animate-menu-in` | An overlay arrived (packages/ui). The backdrop fades its colour, never the panel's opacity |
| `animate-backdrop-out` + `animate-modal-out` / `animate-drawer-out` / `animate-toast-out` | An overlay left. `usePresence` keeps it mounted and `inert` for the 180ms exit |
| Sliding indicator (`SegmentedTabs`, `AppSidebar`) | Which tab or page is current. One background moves by transform; the item paints its own until measured |
| Sidebar width transition | Collapse and expand. Icons keep a fixed inset; labels fade back in |
| `animate-page-in` | A route arrived in the app shell: `(app)/template.tsx`, enter only, 240ms |
| `animate-rise` | Blocks arriving with their data after a skeleton, in order (`--i`), at most 250ms in all |
| `animate-panel-in` | Content swapped in place: a tab's panel, or the next-action bubble when the action changes |
| `animate-progress-fill` | A progress bar's amount, filled from zero on mount (`ProgressBar` carries it) |
| `animate-tick-pass` / `animate-grow-up` | A tick passing or a bar growing to its value, in turn |
| `AnimatedCounter` | A total counting to its real value: once on load, then from the old value on change |
| `AnimatePresence` + `layout` (plan list) | Items arriving, leaving or moving after AI Coach is applied or removed |
| `AnimatedCheck` | A success the server confirmed |
| `animate-fade-in-late` | A loader that is usually gone in <400ms stays invisible that long instead of flashing |
| `animate-notification-in` | A realtime item was inserted at the top of a list |
| `.lecter-applied` | The studio's authored moment: Lecter wrote into the author's form. A ring settles onto exactly the fields it touched, then fades |

The app shell has no scroll reveals, no parallax and no page-load choreography beyond the 250ms
rise. Charts (recharts) animate when their data or range changes. Their input is memoised, so an
unrelated re-render never replays them.

Every utility has a `prefers-reduced-motion` path:
- **Removed:** movement.
- **Kept:** colour and opacity that carry meaning. The Lecter ring still fades, and a leaving
  overlay fades instead of sliding.
- **Counters** show their value at once.

## Difficulty badges

| Difficulty | Text | Background |
|---|---|---|
| Cơ bản | `navy` | `border-soft` |
| Trung bình | `white` | `primary` |
| Nâng cao | `white` | `navy` |

## Shared components

**`packages/ui` is the only home for primitives.** Every app imports them from `@codementor/ui`.
An application never defines its own `Button`, `Card`, `Input`, or `PageHeader` — **no two
exported components may share a name**, and a duplicate is deleted, not aliased.

`apps/<app>/src/components/` holds **composed, domain-aware** components only: things that know
about roadmaps, courses, study groups, or problems.

### Primitives — `packages/ui/src/`

| Component | Notes |
|---|---|
| `Button` | Variants `primary` \| `outline` \| `ghost`; sizes `sm` \| `md`. `radius-md`. |
| `Input` | Optional leading icon slot; `radius-md`. |
| `Card` | Bordered surface container, `radius-lg`, `shadow-card`. No default padding. |
| `Badge` / `DifficultyBadge` | Generic tone badge; `DifficultyBadge` maps Cơ bản/Trung bình/Nâng cao to the table above. `radius-sm`. |
| `StatusBadge` | State pill for tables and rows. |
| `PageHeader` | Title · subtitle? · actions?. **The only component that emits an `<h1>`.** |
| `Breadcrumb` | `items: {label, href?}[]`. `<nav aria-label="breadcrumb">`; last item unlinked, `aria-current="page"`. Rendered by the shell, not by pages. |
| `StatStrip` | One hairline-separated row of label/value pairs, ≤64px. Max one per page. |
| `FilterBar` | Search + selects + mobile bottom sheet + active-filter count. The **only** filter surface. |
| `Select` | Styled single-select used inside `FilterBar`. |
| `SegmentedTabs` | Status/category switching above a list. Max one row per page. |
| `ProgressBar` | Thin linear indicator, `h-1.5`, `bg-primary` on `bg-border-soft`. |
| `Modal` / `SideDrawer` | Overlay surfaces. The only place `shadow-modal` / `shadow-dropdown` are used. |
| `DataTable` / `TablePagination` | Table shell and the **single** pagination implementation. |
| `ManagePage` / `DashboardShell` | Layout shells for the lecturer/admin apps. |
| `workspace/*` | Pane, tab bar, resize handle, language dropdown for the editor surfaces. |

### Composed — `apps/client/src/components/`

| Component | Notes |
|---|---|
| `EntityCard` | Tile/cover + title + description + tags + stats + progress + CTA. The card for every browse grid. |
| `ProblemRow` | Dense, scannable list row. The row for every dense list. |
| `Sidebar` / `Topbar` | The app shell. `Topbar` carries the breadcrumb. |
| `roadmap/*`, `study-group/*`, `lesson-player/*` | Domain families. |
