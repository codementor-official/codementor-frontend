# CodeMentor interface system: icons

Decided 2026-12-11; accent made default-on the same day. This file is the standard for every icon in the three apps (client, lecturer and admin) and the shared packages. Brand and marketing surfaces follow `DESIGN.md`, and the application shell follows `DESIGN-SYSTEM.md`. This file covers icons only.

## Direction

Icons follow technical minimalism. They are quiet, exact and read like instrument labels, and they never decorate.

A screen is ink and grey, and every CodeMentor glyph carries one small orange detail, always. That detail is the brand's signature inside the product: it marks the glyph as CodeMentor's own, the way the orange marks the logo. Where you **are** is shown by the glyph's outline and its row (ink, a background, a weight), never by turning the orange on. This is the same "mentor's mark" doctrine as `DESIGN.md`: orange points, it does not fill.

## Two sources, one grammar

| Source | Use it for | Import |
|---|---|---|
| **CodeMentor glyphs** | Places and things in this product: navigation destinations, page identity, domain objects, the named assistants, topic categories | `@codementor/ui/icons` |
| **Phosphor, regular weight** | Actions and states: close, add, edit, delete, check, warning, loading, carets, arrows, upload, copy, sort | `@phosphor-icons/react/ssr` (default weight, never `bold`) |

Both draw the same way, so they sit side by side without one looking heavier:
- 24-unit `viewBox`.
- 1.5-unit stroke (Phosphor regular is 16/256 of the box, which is the same weight).
- Round caps and joins, no fills.
- Live area 3–21, with circles allowed out to 2.5–21.5.
- Container corners have a 2-unit radius, and boxes inside a glyph have a 1-unit radius.

Phosphor's `fill` weight is allowed only for a toggled state that means "on": a filled star, a pinned pin. Never use it for emphasis.

### CodeMentor glyph anatomy

Each glyph has exactly two paths:
1. **Outline**, drawn in `currentColor`.
2. **Accent**: the one identifying detail, at the same 1.5 stroke, drawn in `var(--cm-icon-accent, var(--icon-accent, currentColor))`.

The accent is orange at rest, in every state. Its colour is one token, `--icon-accent`, set in `packages/ui/src/theme.css` for all three apps:

| Surface | `--icon-accent` | Why |
|---|---|---|
| App shell, light | `#EA580C` | The app's primary orange (`--color-primary`) |
| App shell, dark | `#FB923C` | A lighter step of the same hue: `#C2410C` is too dim as a 1.5px stroke on a dark rail |
| Landing and brand surfaces | `#FD6E01` | The logo's orange; `.landing` sets `--icon-accent: var(--orange)` |

To re-colour one glyph, set `--cm-icon-accent` on it or an ancestor; it wins over `--icon-accent`. Nothing turns the accent on or off: there is no activation rule, and `data-icon-accent` no longer exists. Without the token (a glyph rendered outside any app theme) the accent falls back to `currentColor`.

A glyph is `aria-hidden` by default. If you pass `aria-label` (or `aria-labelledby`), it becomes `role="img"`. `focusable="false"` is always set.

| Glyph | Means | Accent (the mark) |
|---|---|---|
| `Course` | A course, lessons | The logo's bookmark |
| `Roadmap` | A learning path | The goal node |
| `Practice` | Practice and exercises (`/practice`, `/solve`) | The cursor where the learner writes |
| `Judge` | Grading, the judge, submissions | The failing test's × |
| `Article` | Articles and posts | The headline |
| `Certificate` | Certificates | The seal |
| `Saved`, `Receipt`, `Explore`, `Dashboard`, `Group`, `Profile`, `Document` | Their nav destinations | One detail each |
| `Codey` | Codey, the pair programmer beside the editor | The cursor eye |
| `Tutor` | Trợ lý AI, which answers from **group documents**. Also the plan row for AI questions | The citation bar |
| `Lecter` | Lecter, the authoring agent (lecturer app, group exercise studio) | The ink hole of the nib |
| `Coach` | AI Coach, the daily plan on the dashboard | The first step's check |
| `Author` | Authoring a problem (pending a product decision) | The written line |
| `Moderate`, `Report`, `Wallet`, `Revenue`, `Offer`, `Plan`, `Pulse`, `Flag`, `Journal`, `Settings` | Lecturer and admin destinations | One detail each |
| `Foundation`, `Web`, `System`, `Database`, `Algorithm`, `Data` | Topic categories. `Data` (a chip) also marks Vận hành AI in admin | One detail each |

A new glyph goes in `packages/ui/src/icons.tsx` with the `box()` and `ring()` helpers, follows the grammar above, and joins this table. If Phosphor already has the concept as an action or state, use Phosphor.

## Semantics: one meaning per icon

- **No sparkle for AI.** Every assistant has its own face: Codey, Tutor, Lecter, Coach. `SparkleIcon` meant five things before 2026-12-11 (AI, "for you", paid plan, locked, takeaways) and is no longer used.
- **Replacements for what the sparkle used to mean:**
  - "For you" or personalised: `UserFocusIcon`.
  - Locked by plan: `LockSimpleIcon`.
  - Generate code: `FileCodeIcon`.
  - Takeaways: `LightbulbIcon`.
  - Pricing: the `Plan` glyph.
  - Create: `PlusIcon`.
  - Open an editor: `PencilSimpleLineIcon`.
- **Loading** is `CircleNotchIcon` with `animate-spin`. Nothing else spins.
- **Verdicts:** pass uses `CheckIcon`, fail uses `XIcon`. Status colour comes from the row (`text-success` or `text-danger`), not from the icon.

## Size

| Token | Tailwind | Use |
|---|---|---|
| 14px | `size-3.5` | Beside `text-xs`: sm buttons, tabs, KPI labels, inline metadata |
| 16px | `size-4` | Default, beside `text-sm`: md buttons, inputs, menus |
| 20px | `size-5` | Navigation rail, standalone icon buttons, the landing menu |
| 24px | `size-6` | Empty states, drawer headers |
| 28px | `size-7` | Assistant welcome only (the Lecter page) |

Always size with `size-*`, never `h-* w-*` pairs. `Button` (in both `packages/ui` and the client app) sizes an icon child automatically: 14px in `sm`, 16px in `md`, with `shrink-0`. An explicit `size-*` on the icon still wins.

## Colour and theme

- Icons are always `currentColor`. They take the colour of their text: muted at rest, ink when current. The glyph's accent stays orange in both.
- **Never colour a whole icon orange** (`text-primary` on an icon). Orange comes only through the glyph's accent detail. Phosphor icons have no accent and stay one colour.
- **Semantic colours** (`text-danger`, `text-success`) belong to the row or badge that carries the status, and the icon inherits them.
- **Dark mode** needs no icon code. `currentColor` and `--icon-accent` both flip with the theme.
- **Tiles.** The only icon tile is the neutral one: 36px, `rounded-lg bg-muted text-foreground`, with an 18px icon (as in `PageHeader`). Its glyph carries the orange accent like any other. Orange-filled tiles are gone.

## Accessibility

- A decorative icon is `aria-hidden`. Glyphs do this themselves. Put `aria-hidden="true"` on Phosphor icons that sit beside text.
- An icon-only control carries the label on the **control** (`aria-label`), not on the icon.
- The current or active state is never shown by orange. It is shown by the outline turning ink plus a background and `font-semibold` (sidebar) or an underline bar (tabs).
- Touch targets are 44×44px on marketing and mobile surfaces. In the dense app shell they are at least 32px (`h-8`) or 36px (`h-9`).

## UI icons vs feature illustrations

- **UI icons** are 14–24px, follow the grammar above and sit beside a label.
- **Feature illustrations** are 64px or larger. They are product fragments or authored plates, follow `DESIGN.md`, and have their own drawing technique.
- **Never mix the two:**
  - Don't enlarge a UI icon into an illustration.
  - Don't put icons in coloured squares as feature art. A grid of icon tiles on the landing page is banned.
  - Don't use an illustration as a control.

## Kept as they are

Do not redraw any of these:
- The **logo** (`BrandLogo`, `public/brand-mark*.png`).
- **Programming language icons** (`public/tech-icons/*.svg`).
- **Provider logos** (`components/provider-icons.tsx`: Google, Facebook).
- **Codey's pixel sprite** (`public/mascot-sprite.png`). It appears beside Codey in the solve workspace, and, since 2026-12-11 by user decision, as the greeting on the learner dashboard (see `DESIGN-SYSTEM.md` → Dashboard). Nowhere else.

## No emoji or glyph stand-ins

- No emoji or Unicode symbols (✓ ✗ ★ ▸ ↺ 📎) act as icons in the UI. Use a Phosphor icon or a glyph.
- **Stored data:** chat attachments are stored as `"🖼️ name\nurl"` or `"📎 name\nurl"`. The marker is part of the message format and stays in the data. On screen, `workspace-chat.tsx` renders it as `ImageIcon` or `PaperclipIcon`.
- **Typographic arrows** (→) are allowed only inside running link text on marketing pages (`DESIGN.md`), never as a standalone control icon.
- **Legacy data:** the unreachable mock data in `apps/client/src/data/roadmaps.ts` still carries emoji thumbnails. Remove it together with that legacy route, not before.

## Component patterns

- **Sidebar link** (`AppSidebar`): `h-9`, 20px glyph with no colour class, so it follows the link. At rest it is `text-muted-foreground`. When current it gets `aria-current="page"`, `bg-sidebar-accent font-semibold`, and its outline turns ink. The orange accent is the same in both states.
- **Workspace tab** (`packages/ui/src/workspace/tab.tsx`): 14px icon, `aria-hidden`. The button carries `data-state="active|inactive"` for styling; the glyph's accent does not depend on it. `TAB_META` icons use `text-foreground`.
- **PageHeader:** the neutral 36px tile with an 18px icon. Pages pass a glyph for their identity, for example `Tutor` on `/ai-tutor`.
- **KPI strip:** 14px icon, no stroke override.
- **Input:** leading icon slot, 16px, `text-muted-foreground`.

## Icons in motion

Added 2026-12-11 with the motion system (`docs/MOTION_GUIDELINES.md`). Icons are not animated
for their own sake. An icon moves only as part of its control's feedback:

| Motion | Where | How |
|---|---|---|
| Spinning | Loading only (`CircleNotchIcon`) | `animate-spin`. Nothing else spins |
| Arrow nudge | A trailing `ArrowRightIcon` or `CaretRightIcon` in a link or button | The `.nudge` class (app) or `.arrowLink svg` (landing): 3px toward the destination on hover or keyboard focus |
| Plus to × | The FAQ disclosure glyph | Rotates 45° and takes the orange when its answer is open |
| Drawn check | A confirmed success (`AnimatedCheck`, `components/motion/animated-check.tsx`) | The ring, then the tick, drawn with `stroke-dashoffset`. It uses the same 24-unit box and 1.5 stroke as the icon set |
| Drawn glyph | The Codey station and the failing-test × on the landing's loop track | They appear when the drawing line reaches them |

Rules:
- A glyph's orange accent never animates on its own. It does not pulse, glow or fade in
  separately from the outline.
- With reduced motion, the nudge and the rotation are instant, and a drawn check appears
  already finished.

## Checking icon work

1. Look at the rendered page at 1280px and 375px, in light and dark, with real `.dark` on `<html>`. A theme switch transitions colours for about 200ms, so read computed colours after it settles. Every glyph's accent should read `rgb(234, 88, 12)` in light and `rgb(251, 146, 60)` in dark, idle or current.
2. Put a glyph next to the nearest Phosphor icon at 20px. Neither should look heavier.
3. Tab through the page: every icon-only control announces a label, and no decorative icon is read aloud.
