---
name: CodeMentor
description: Learn to program by writing code that gets graded, with a mentor that points instead of answering.
colors:
  ground: "#0A0A0B"
  ground-raised: "#0F0F11"
  panel: "#141416"
  hairline: "rgb(255 255 255 / 0.08)"
  hairline-strong: "rgb(255 255 255 / 0.14)"
  ink: "#F4F4F5"
  muted: "#A1A1AA"
  quiet: "#8B8B94"
  faint: "#71717A"
  mentor-orange: "#FD6E01"
  mentor-orange-hover: "#EA580C"
  mentor-orange-deep: "#C2410C"
  orange-wash: "rgb(253 110 1 / 0.1)"
  fail-tint: "#1C120B"
  error: "#F87171"
typography:
  display:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "clamp(2.5rem, 1.1rem + 4.8vw, 4.75rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 1.15rem + 2.4vw, 3rem)"
    fontWeight: 600
    lineHeight: 1.16
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  lede:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1rem + 0.25vw, 1.1875rem)"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  body-small:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: 1
  meta:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: 1.45
  plan-name:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
  price:
    fontFamily: "Be Vietnam Pro, system-ui, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.02em"
  mono:
    fontFamily: "Roboto Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 400
    letterSpacing: "0em"
rounded:
  sm: "6px"
  md: "8px"
  lg: "12px"
  dot: "50%"
spacing:
  gutter: "clamp(1rem, 4vw, 2rem)"
  container: "1200px"
  section: "clamp(5rem, 3.5rem + 6vw, 9rem)"
  section-final: "clamp(6rem, 4rem + 8vw, 11rem)"
  block: "clamp(3rem, 2rem + 3vw, 4.5rem)"
  row: "1rem"
  cell: "0.875rem 1rem"
components:
  button-primary:
    backgroundColor: "{colors.mentor-orange}"
    textColor: "{colors.ground}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 1.25rem"
    height: "2.75rem"
  button-primary-hover:
    backgroundColor: "{colors.mentor-orange-hover}"
    textColor: "{colors.ground}"
  button-quiet:
    backgroundColor: "rgb(255 255 255 / 0.02)"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 1.25rem"
    height: "2.75rem"
  button-quiet-hover:
    backgroundColor: "rgb(255 255 255 / 0.05)"
  nav:
    backgroundColor: "rgb(10 10 11 / 0.82)"
    textColor: "{colors.muted}"
    height: "4rem"
  assistant-tab:
    textColor: "{colors.muted}"
    padding: "1.125rem 1rem"
  assistant-tab-selected:
    backgroundColor: "rgb(255 255 255 / 0.045)"
    textColor: "{colors.ink}"
  assistant-cell:
    backgroundColor: "{colors.ground-raised}"
    rounded: "{rounded.lg}"
    padding: "clamp(1rem, 0.5rem + 2vw, 2rem)"
    height: "clamp(20rem, 12rem + 20vw, 30rem)"
  course-row:
    textColor: "{colors.ink}"
    padding: "1.25rem 0"
  course-thumb:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.sm}"
    width: "8.5rem"
  judge-panel:
    backgroundColor: "{colors.ground-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  verdict-row-marked:
    backgroundColor: "{colors.orange-wash}"
    textColor: "{colors.mentor-orange}"
    padding: "0.625rem 1rem"
  screenshot-frame:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.lg}"
  code-input:
    backgroundColor: "{colors.ground-raised}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.md}"
    height: "2.75rem"
    width: "flex 1 1 18rem, max 22rem"
---

# Design System: CodeMentor

## Overview

**Creative North Star: "The Mentor's Mark"**

The page is ink and grey on a dark neutral ground, and orange marks where to look. A mentor does not highlight everything; it puts one mark on the line that matters. CodeMentor's brand surfaces work the same way: the ground, hairlines and type carry the page in neutrals, and Mentor Orange (#FD6E01) appears only where the learner should act or look next — the primary action, the failing test, Codey's station on the loop, the detail of every CodeMentor glyph, the recommended plan's rule. The direction is Linear-inspired product-led minimalism: the product itself is the imagery, shown as real captures, and the craft sits in spacing, hairlines and type rather than in decoration.

The page opens on CodeMentor's real `/solve` screen, laid back in perspective and fading into the ground, so the mechanism (code, graded tests, a mentor that points instead of answering) is visible before any paragraph. Every section below it takes a different composition: a drawn loop track with the judge specification under it on a raised band, a vertical assistant tablist beside a fixed cell that holds one real UI fragment at reading size, hairline course rows, a roadmap ladder beside a course-outline fragment, a capture with a capability list, a comparison table, an accordion. The SaaS template is refused: no split hero, stat row, icon-tile grid, bento or testimonial wall.

Scope: this file owns the brand and marketing surfaces (the landing page, public pricing, the public certificate page, the auth brand panel). The landing page follows the app theme (system by default, or the user's choice): light uses the client's light tokens, dark keeps the near-black ground described below. Its tokens stay local to the `.landing` scope and flip under `.dark`. The application shell follows `DESIGN-SYSTEM.md` (its own light/dark token flip, `--color-primary` #EA580C). Icons follow `.interface-design/system.md` (CodeMentor glyphs plus Phosphor regular); this file does not restate those rules.

**Key Characteristics:**
- Dark neutral ground (#0A0A0B) with white hairlines at 8% and 14%; no colour fields, no gradients behind content.
- One accent, used as a mark, never as a fill for regions or as text on a large surface.
- Real product captures, redacted, never mock-ups; the hero capture is angled in CSS perspective.
- Be Vietnam Pro set tight at display sizes, with headroom for stacked Vietnamese diacritics.
- Motion tells the story in two authored moments: the showcase turning toward the reader as they scroll, and the learning loop drawing itself. Everything else reveals once, quietly, each section in its own rhythm (see Motion).

## Motion

Decided 2026-12-11. The user asked for a cinematic, scroll-driven landing. Rules and primitives
are in `docs/MOTION_GUIDELINES.md`; the app shell's functional motion is in `DESIGN-SYSTEM.md` →
Motion.

**Hero entrance.** It plays from CSS, before any script, and is complete within about 650ms:
1. The bar fades down.
2. The headline rises 0.3em and wipes open, top-first (600ms). It is never transparent, so it
   stays the page's largest paint.
3. The lede and the actions rise (450ms, from 120 and 200ms). The actions take clicks from the
   first frame.

**Authored moment 1: the showcase.** The `/solve` capture settles on load (1400ms). As the
visitor scrolls, it turns toward them through a spring (`showcase.tsx`):

| Property | Laid back (top of page) | Facing (stage centred in the viewport) |
|---|---|---|
| rotateX | 30° | 9° |
| rotateY | −12° | −3.5° |
| rotateZ | −6° | −1.75° |
| Lift | 6% | 0 |

- Scrolling back up reverses it.
- The fade into the ground moves down with the turn (`--turn`), so the failing test the caption
  cites stays legible.
- Desktop (761px and wider) only. Phones keep their gentle fixed tilt.
- With reduced motion it rests at the facing pose.

**Authored moment 2: the loop.** The loop draws itself once, in this order:
1. The track draws left to right over 1s.
2. Each station appears as the line reaches it: the failing test's × at about 0.6s, Codey at
   about 0.8s.
3. The orange return arc draws back to the editor.
4. Each step column arrives with its station.

**Section reveals.** Each section reveals once, with `<Reveal>`. Scrolling back up never hides
anything. Each section has its own rhythm:

| Section | Motion |
|---|---|
| Headings | Wiped in (`mask`) |
| Verdict rows, course rows, FAQ | Stagger up |
| Assistant tabs | Stagger; the chosen description opens on grid rows; the capture comes into focus (one bounded 4px blur) |
| Roadmap ladder | The ink rule draws, then the levels step in |
| Group capabilities | Slide in from the right beside the capture |
| Pricing | Columns cascade; the recommended plan's orange rule draws once, with no pulse; the billing pill slides; the new price rises in |
| FAQ answers | Open to their height |
| Footer | Fades |

The Learning and Groups captures drift ±20 to 28px against the scroll, on desktop only.

**Bar.** Over the first 120px of scroll, the bar takes its surface, hairline and soft shadow. This
is scroll-driven CSS. Where it is unsupported, the bar keeps its scrolled look.

**Hover and press.**
- A course row's thumbnail eases to 1.06 inside its frame, and its title underline fades in.
- Arrows lean 3px toward where they go.
- Buttons press to 0.97.

## Colors

A zinc-neutral ground with a single warm accent that is spent sparingly. The values below are the dark theme; light mirrors the client's light tokens (white ground, ink #18181B, orange #EA580C).

### Primary
- **Mentor Orange** (#FD6E01): the logo's orange. The primary button fill (with a ground-coloured label), the loop's failing station and return arc, the top rules of the two marked loop steps, the text of the marked verdict row, the recommended plan's top rule and its "recommended" label, the provenance dot under a capture, the "never" glyph in an assistant's description, the arrow of an arrow link, the open FAQ glyph, the focus ring, and the accent detail of every CodeMentor glyph (the landing pins `--icon-accent` to Mentor Orange, so glyphs carry it at rest, not only when selected).
- **Mentor Orange Hover** (#EA580C): the primary button's hover fill only.
- **Mentor Orange Deep** (#C2410C): the text selection background (with white text).
- **Orange Wash** (rgb(253 110 1 / 0.1)): the tint of the one marked verdict row ("Có test chưa đúng") in the judge panel.
- **Fail Tint** (#1C120B): the fill behind the loop's failing station, here and in the stacked mobile track.

### Status
- **Error** (#F87171): the certificate-code validation line, always with a warning glyph. Errors never borrow Mentor Orange, so an error never reads as the brand accent.

### Neutral
- **Ground** (#0A0A0B): the page background, also set on `html` so overscroll stays dark; the primary button's label colour.
- **Ground Raised** (#0F0F11): the loop band (the one raised section), the judge panel, the assistant cells, the Lecter panel, mobile plan cards, the certificate input, the footer band.
- **Panel** (#141416): behind screenshots while they load, course thumbnails, the mobile menu panel.
- **Hairline** (rgb(255 255 255 / 0.08)): section dividers, row rules, card borders.
- **Hairline Strong** (rgb(255 255 255 / 0.14)): quiet button borders, screenshot frames, the billing-cycle switch, the table head rule. The loop track is drawn heavier, at 28% white and 1.5px, so the signature reads.
- **Ink** (#F4F4F5): headings, body emphasis, active states.
- **Muted** (#A1A1AA): ledes, descriptions, nav links, inactive tabs.
- **Quiet** (#8B8B94): metadata, captions, the second clause of a two-part heading, plan taglines, struck-through list prices, excluded plan features, input placeholders, the certificate helper line, the footer base line.
- **Faint** (#71717A): the dashes of the Lecter panel's list. Decorative marks only; never text a visitor must read (about 4:1 on the ground).

### Named Rules
**The Mark, Not the Field Rule.** Orange marks a point (a button, a rule, a dot, a glyph, one tinted row); it never fills a section, a card or a band. If orange covers more than a button's area on screen, it is wrong.

**The Ink Label Rule.** Mentor Orange (#FD6E01) never carries white text. Labels on orange use the ground colour (#0A0A0B, about 7:1); white text sits only on Mentor Orange Deep (#C2410C), as in the selection.

**The One Loop Rule.** In the drawn loop, orange marks only the failing station (an 18px square with an ×, on Fail Tint) and the return arc from Codey back to the editor. Codey's station is the Codey glyph in Ink, carrying its own orange detail; the other three stations stay in the track colour.

## Typography

**Display and Body Font:** Be Vietnam Pro (400, 500, 600, 700, 800; Latin and Vietnamese subsets), loaded for the landing only. It is designed for Vietnamese first and keeps stacked diacritics clean at display sizes.
**Mono Font:** Roboto Mono (from the app root), for certificate codes and the code input.

Headings are set tight (negative tracking from -0.01em to -0.035em) and balanced; ledes, paragraphs, list items, definitions and captions are pretty-wrapped (`.landing :where(p, dd, li, figcaption) { text-wrap: pretty }`). Numbers in prices, durations and tables use tabular figures.

### Hierarchy
- **Display** (600, clamp(2.5rem, 1.1rem + 4.8vw, 4.75rem), line-height 1.1, -0.035em; max 22ch in the hero, 16ch in the final call to action): the hero headline and the closing headline. Two per page.
- **Headline** (600, clamp(1.875rem, 1.15rem + 2.4vw, 3rem), line-height 1.16, -0.03em): section headings. A heading may carry a second clause in Quiet inside a `span`, which replaces any label above the heading.
- **Title** (600, 1.0625rem, line-height 1.35, -0.01em): assistant names, FAQ questions; course names and loop steps at 1rem.
- **Plan Name** (600, 1.125rem) with its "recommended" label (600, 0.8125rem, orange), and **Price** (600, 1.75rem, -0.02em, tabular): the pricing table head.
- **Lede** (400, clamp(1.0625rem, 1rem + 0.25vw, 1.1875rem), line-height 1.6, Muted; max 38 to 40rem): the paragraph under a display or headline.
- **Body** (400, 1rem, line-height 1.65) and **Body Small** (0.875rem, line-height 1.55, Muted): descriptions, table cells (0.9375rem), FAQ answers (0.9375rem, max 62ch).
- **Label** (600, 0.9375rem, line-height 1): button and arrow-link labels; 0.875rem in the nav and plan actions.
- **Meta** (400, 0.8125rem, line-height 1.45, Quiet): captions, provenance lines, course meta lines, plan notes, the certificate helper line.
- **Mono** (Roboto Mono, 0.8125rem to 0.875rem): certificate code input (letter-spacing 0.04em there).

### Named Rules
**The Diacritic Headroom Rule.** Display line-height never goes below 1.1 and headlines stay at 1.16 or more: Vietnamese stacks marks above and below (ặ, ữ, ệ) and tighter leading clips them.

**The Heading Speaks First Rule.** Nothing sits above a heading: no eyebrow, kicker or small uppercase label. Context goes into the heading's own Quiet second clause.

**The Whole Word Rule.** A Vietnamese word is several space-separated syllables, and `text-wrap: balance` will happily break between them ("khép / kín", "vận / hành"). In display and headline copy, join the syllables of a word that must not split with a no-break space (`khép&nbsp;kín`, `code&nbsp;thật`, `đầu&nbsp;tiên`).

## Layout

A single centred column: `min(100% - 2 × gutter, 1200px)`, gutter clamp(1rem, 4vw, 2rem). Sections pad clamp(5rem, 3.5rem + 6vw, 9rem) top and bottom and are separated by a single Hairline rule; the final call to action pads clamp(6rem, 4rem + 8vw, 11rem). Inside a section, the block after the heading sits clamp(3rem, 2rem + 3vw, 4.5rem) below it (clamp(2.5rem, 2rem + 2vw, 3.5rem) for the course rows and pricing table). Section heads cap at 48rem. One section breaks the rhythm on purpose: the loop band (loop plus judge panel) sits on Ground Raised under a Hairline, the page's one tonal band.

Compositions are two-column grids (22rem tablist beside an assistant cell; 24rem ladder beside a course-outline fragment; capture beside a capability list; 1fr/1.5fr FAQ) that collapse to a single `minmax(0, 1fr)` column at 900px, so a fixed-width fragment can never widen its column. Rows are lists separated by hairlines rather than boxed cards (courses included); boxes appear only for the judge panel, the assistant cells, the Lecter panel and mobile plans.

Breakpoints observed: 359px (the header's primary button hides), 360px (small-phone hero: 2.125rem display, tighter top padding), 520px (hero actions stack at full width), 560px (course row: thumbnail beside title, price under it), 600px (verdict rows and the judge header stack; fragments narrow), 760px (mobile showcase geometry), 900px (two-column compositions, course rows, loop and pricing table collapse), 1080px (nav anchors and sign-in fold into the menu).

The sticky nav is 4rem tall; anchored sections carry a 5rem scroll margin.

## Elevation & Depth

The page is flat with tonal layering: Ground, Ground Raised and Panel separate planes, and hairlines do the rest. Shadows appear only under screenshots and the floating mobile menu, where something actually sits above the ground.

**Shadow Vocabulary:**
- **Showcase shadow** (`0 0 0 1px rgb(0 0 0 / 0.6), 0 40px 120px -40px rgb(0 0 0 / 0.9)`): the angled hero capture.
- **Top highlight** (`inset 0 1px 0 rgb(255 255 255 / 0.14)` on a pseudo-element): the 1px light edge along the top of the angled capture.
- **Flat capture shadow** (`0 30px 80px -40px rgb(0 0 0 / 0.9)`): straight-on captures and fragments (assistant cells, course outline, group capture).
- **Menu shadow** (`0 24px 48px -12px rgb(0 0 0 / 0.6)`): the mobile menu popover.

The nav uses a translucent ground (rgb(10 10 11 / 0.82)) with `backdrop-filter: saturate(140%) blur(12px)`.

### Named Rules
**The Angled Showcase Rule.** The hero capture sits on a plane rotated `rotateX(30deg) rotateY(-12deg) rotateZ(-6deg) translate3d(0, 6%, 0)` from its top-left corner, inside a stage with `perspective: 2400px` and `perspective-origin: 50% 0%`. The fade is a mask on the plane itself (`linear-gradient(to bottom, #000 56%, transparent 92%)`), and the stage clips only its bottom edge (`clip-path: inset(-50vh -100vw 0 -100vw)`), so the plane may rise above the stage but never spills into the next section. A stage overlay (`.stage::after`, `z-index: 1`, the bottom 48% of the stage and 2px past its edge: clear, then `rgb(10 10 11 / 0.85)` at 55%, then the ground at 82%) finishes the fade inside the stage, so the bottom clip always falls on solid ground and no row of the capture survives between overlay and clip. The plane is `min(1120px, 100vw)` wide and carries `hero-run.webp` (2142×1270: the editor, the judge's results and Codey's reply, cropped from the full `/solve` capture), so at 1440×900 Codey's reply sits inside the viewport and the verdict banner reaches the fold. Below 760px the stage uses `perspective: 1400px`; the plane starts at the gutter, widens to 165vw and eases to `rotateX(14deg) rotateY(-8deg) rotateZ(-3deg) translate3d(0, 2%, 0)`, so the code and verdict rows stay legible and Codey bleeds off the right edge.

## Shapes

Three radii: 6px for small hit areas inside other shapes (nav links, menu items, the selected billing cycle, the focus ring) and for course thumbnails, 8px for buttons, inputs, the logo link and the cycle switch, and 12px for every card, screenshot frame and panel. The only circle is the 6px provenance dot. Borders are always 1px hairlines; the one 2px rule is the Ink top edge of the roadmap ladder, and the recommended plan's 2px orange top rule (an inset shadow on its table head cell). Section and row structure is drawn with horizontal rules, never with vertical side stripes.

## Components

### Buttons
Compact, solid and plain.
- **Primary** (Mentor Orange fill, Ground label, 8px radius, 2.75rem tall, 0 1.25rem padding, Label type): one per view region, for the main action ("Bắt đầu học miễn phí"). Hover: Mentor Orange Hover. Active: 1px downward nudge. Focus: 2px Mentor Orange ring, 3px offset. In the nav it shrinks to 2.25rem tall. It belongs to free learner signup: paid plans never get the orange fill.
- **Quiet** (transparent with 2% white wash, Ink label, 1px Hairline Strong border, same size): the secondary action, and every plan's action (full width, 2.75rem). Hover: border to 28% white, wash to 5%.
- **Arrow link** (Ink label, orange Phosphor caret that moves 3px right on hover): "see more" links beside a section head.

### Navigation
A sticky 4rem bar on translucent Ground with a bottom Hairline. Left: the dark brand mark (`brand-mark-dark.png`, 30px) and wordmark (800 weight, "Mentor" in orange). Centre: six anchors that never wrap (Nền tảng, Trợ lý AI, Khóa học, Lộ trình, Nhóm học, Gói nhóm) in Muted, Ink on hover; "Gói nhóm" says plainly that the plans are for groups, not courses. Right: "Đăng nhập" and a compact primary button. Below 1080px the anchors and sign-in fold into a native popover menu (`popover="auto"`, 2.75rem square trigger, a 12px Panel panel fixed under the bar at the gutter, with the menu shadow): Esc and a tap outside close it, and choosing an item closes it so it never covers the section it jumped to. The header's primary button stays in the bar down to 360px.

### Assistant Tablist (signature)
A vertical ARIA tablist with arrow-key navigation, ruled by hairlines, beside a capture of the selected assistant. Tabs are Muted with a 2% wash on hover; the selected tab is Ink on a 4.5% white wash and expands to show the assistant's job and its "never" line, marked by an orange Phosphor prohibit glyph. Each tab is named by its assistant alone (`aria-labelledby` on the name, the "where" line as its description). Every tab's CodeMentor glyph carries its orange detail at rest (default-on accent); selection changes only the glyph's outline from Muted to Ink. There is no orange bar or side stripe on the active tab.

The selected assistant's capture sits in an **Assistant Cell**: a fixed-height (clamp(20rem, 12rem + 20vw, 30rem)) Ground Raised box, 12px radius, Hairline border, with the capture at its reading size (half its 2x pixel width) and centred with `place-items: safe center`. Each capture is cropped to the one thing the assistant does: Codey's reply panel, the Tutor's start screen, the AI Coach card. A capture taller than the cell starts at the top and fades out at its bottom. Lecter, which has no capture, shows a typographic panel as tall as a cell plus its caption, so switching tabs never moves the page.

### Showcase Capture (signature)
A real screenshot in a 12px Panel frame with a Hairline Strong border, a 1px top highlight and the showcase shadow, set on the angled plane (see Elevation). Straight-on captures use the flat capture frame. A **Fragment** is a straight-on capture shown at its reading size in a fixed-height frame and faded out to the right and the bottom (two intersected masks): the course outline always, the group capture on phones. Every capture is followed by a Meta caption; the hero caption leads with the orange provenance dot, which sits on the caption's first line.

### Loop Track (signature)
A drawn SVG track (1200×100, 1.5px at 28% white) with five stations aligned to the five step columns below: three 9px squares, the failing station (an 18px orange-stroked square with an ×, on Fail Tint) under "Được chấm từng test", and the Codey glyph (26px) under "Nhận gợi ý". One orange arc with an arrowhead returns from Codey to the editor station, labelled "viết lại tới khi đạt" in Muted. Steps sit under a Hairline top rule; the failing and Codey steps' rules are orange. Below 900px the same track runs down the left edge of the stacked steps, with 10px stations and the failing and Codey stations stroked orange. The judge panel follows the loop in the same raised band.

### Course Row
Hairline-ruled rows in two columns (one below 900px): an 8.5rem 16:9 thumbnail (6px radius, Panel, 10% white inset outline), then the course title (Title at 1rem) with a Meta line drawn above it (level · lessons · hours · author; the title comes first in the DOM, the meta line is moved up with `order: -1`), Quiet topics, and a tabular price right-aligned (struck list price in Quiet). The platform's house author account is never shown. Below 560px the thumbnail shrinks to 6rem and spans two rows, and the price moves under the title. The featured set is four free courses, one per entry level step, and the section lede states the live count of free courses.

### Roadmap Ladder
Entry levels down the left in Meta, roadmaps beside them as Title links with a Meta line of course count, hours and "Miễn phí" when the roadmap totals nothing. No totals or prices: those stay on the roadmap page. A 2px Ink rule opens the ladder.

### Judge Panel
Ground Raised, 12px radius, a header row (stacked below 600px), the eight judge languages, then verdict rows in Body Small. The single marked row carries the Orange Wash tint and an orange verdict label; every other verdict label is Quiet.

### Pricing Table
A fixed-layout comparison table with row heads in Muted, tabular cells, Ink for included and Quiet for excluded. The recommended column carries a 2.5% white wash and a 2px orange top rule on its head cell, plus a small orange "recommended" label. The billing cycle is a segmented radio switch (8px outer, 6px selected segment at 8% white). Every plan's action is a quiet button. Below 900px the table becomes a stack of plan cards that list every feature with a check or a minus, so cards compare without memory; the recommended card's border is orange at 55%.

### FAQ Accordion
Native `details` rows ruled by hairlines (`name="landing-faq"`, one open at a time), 3.5rem minimum summary, a plus glyph in Quiet that rotates 45° and turns orange when open; answers in Muted at 62ch. The first question is the beginner's ("where do I start"), answered with a real free course and the fact that nothing needs installing.

### Certificate Verify
Under the final call to action, a ruled row with a Muted label, a mono input that grows from 18rem to 22rem (Ground Raised, 8px radius, Hairline Strong border, Quiet placeholder, 2.75rem tall) and a quiet "Xác minh" button, then a persistent Quiet helper line that states the format before anyone submits. A validation error is a Meta line in Error red with a warning glyph.

## Do's and Don'ts

### Do:
- **Do** keep the brand surfaces dark (#0A0A0B ground) regardless of the app theme, with all colours scoped to the brand surface.
- **Do** spend Mentor Orange (#FD6E01) only as a mark: the primary button, the loop's failing station and return arc, the one marked verdict row, the recommended plan's top rule, and small glyph or dot accents.
- **Do** put the ground colour (#0A0A0B) on orange buttons, never white.
- **Do** use real product captures, redacted (account renamed, dev badge hidden, admin-only controls removed), with provenance recorded next to the raster files.
- **Do** keep display line-height at 1.1 or more and headline line-height at 1.16 or more for Vietnamese diacritics.
- **Do** honour reduced motion: with `prefers-reduced-motion: reduce`, nothing is hidden for a reveal, the showcase rests at its facing pose, the loop is drawn already, entrance and swap animations are off, and transitions drop to 0.01ms. Only the bar's colour change remains.
- **Do** keep the logo artwork and its dark mark (`brand-mark-dark.png`) unchanged.
- **Do** give every touch target at least 2.75rem (44px): buttons, plan actions, the billing-cycle segments, footer links, the certificate input and button, menu items.
- **Do** keep each Vietnamese word whole in display and headline copy with no-break spaces.
- **Do** use the `--ease-out` curve (cubic-bezier(0.16, 1, 0.3, 1)) at 120 to 280ms for interface state and 700ms for reveals, reserving the 1400ms settle for the hero showcase alone.

### Don't:
- **Don't** put an eyebrow, kicker or small uppercase label above a heading.
- **Don't** use side stripes or vertical accent bars on tabs, cards, rows or callouts.
- **Don't** show mock-ups, illustrated product frames or fabricated UI; where no capture exists (Lecter), use type.
- **Don't** fill sections, cards or bands with orange, or use orange gradients.
- **Don't** use Codey's pixel sprite anywhere except beside Codey itself.
- **Don't** build a split hero, stat row, icon-tile grid, bento layout or testimonial wall.
- **Don't** add a third authored motion moment. The showcase turn and the loop draw are the two; everything else stays a quiet, one-time reveal or a direct response to input.
- **Don't** hide server-rendered content waiting for a script, re-hide anything on scroll-up, pulse the recommended plan, or hijack the wheel (no smooth-scroll library).
- **Don't** put the orange fill on a paid plan's button, or lead the learner path with prices: totals stay on the course and roadmap pages.
- **Don't** show a capture smaller than it can be read; crop to the one thing it proves and show it at reading size, or use type.
- **Don't** clip the angled showcase at its top or sides, or put its mask on the stage instead of the plane; the stage only adds the bottom overlay that finishes the fade.
