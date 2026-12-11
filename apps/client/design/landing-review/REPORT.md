# Landing page: final design review and refinement

Date: 2026-12-11. Scope: the client landing page (`apps/client/src/app/page.tsx`, `src/features/landing/`), the CodeMentor glyph system in all three apps, and one dashboard heading. Nothing is committed, deployed or merged.

## Screenshots

| Folder | What |
|---|---|
| `before-redesign/` | The production landing before the redesign |
| `before/` | The redesigned landing before this review: 1920x1080, 1440x900, 1024x768, 768x1024, 390x844, 320x568, plus full pages at 1440 and 390 |
| `after/` | The same viewports after both review rounds |
| `icons/` | Glyph specimens in client, lecturer and admin, light and dark, before the accent change |
| `icons-after/` | The same specimens with the default-on orange accent |

Captures come from `impeccable shot`, which forces eager image loading. In development, that adds a "1 Issue" hydration badge in the lower left corner. A normal page load has no badge and no console error.

## Method

- **Assessment A (design review):** heuristics, cognitive load, emotional journey, personas and product truth. The review checked the live public API and grepped the backend for each FAQ claim.
- **Assessment B (detector and browser checks):** the Impeccable detector on the source, URL scans at 1440, 390 and 320, and console checks.
- **Technical audit (Playwright):** run at six viewports, covering overflow, CLS, LCP, console errors, link status, keyboard focus order, reduced motion and served image sizes.
- **Two capture, assess, fix, recapture rounds**, then a final After capture.

## Scores (Assessment A, before round 2)

Heuristics: 26 of 36 (nine scored; #7 Flexibility is not applicable to a single-visit persuasion page). Cognitive load: moderate, 3 of 8 checks failing. Design specificity: the content is CodeMentor's own, but the visual shell matched the generic dark dev-tool template. The one drawn element that could carry identity was too faint and hidden on mobile.

| # | Heuristic | Score |
|---|---|---|
| 1 | Visibility of system status | 3 |
| 2 | Match with the real world | 3 |
| 3 | User control and freedom | 2 |
| 4 | Consistency and standards | 3 |
| 5 | Error prevention | 3 |
| 6 | Recognition over recall | 3 |
| 8 | Aesthetic and minimalist design | 3 |
| 9 | Error recognition and recovery | 3 |
| 10 | Help and documentation | 3 |

## Round 1 (from Assessment B and the technical audit)

- Wrapping:
  - Paragraphs, definitions, list items and captions are pretty-wrapped, which removes the one-word last lines.
  - The certificate form overflowed at 320px; it now grows from 18rem up to 22rem and its input can shrink.
- Contrast and type:
  - The certificate placeholder moved from Faint (about 4.0:1) to Quiet.
  - The plan "recommended" label went from 0.75rem to 0.8125rem.
  - Excluded pricing cells use Quiet.
- The "So sánh chi tiết các gói" link was 21px tall; it is now 44px.
- Screenshots are served at quality 90 (`images.qualities: [75, 90]` in `next.config.ts`).

## Round 2 (from Assessment A)

| ID | Sev | Finding | Status | Change |
|---|---|---|---|---|
| F1 | P1 | The beginner path led with prices (3.999.000 ₫ course, 7.998.000 ₫ rung, purchase panel in the capture) while 12 of 18 courses are free | Fixed | Featured courses are four free ones, one per level step (CS50x C, JavaScript cho người mới, MIT 6.006, React). Slugs were checked against the live API. The lede states the live count ("12 trên 18 khóa học miễn phí"). Ladder rows drop totals and say "Miễn phí" only when a roadmap totals 0. The course capture is re-cropped without the purchase panel |
| F2 | P1 | At 1440x900 the hero's proof was cut off: Codey's reply clipped at the right edge, verdicts below the fold | Fixed | New hero crop `hero-run.webp` (editor from line 1, results, Codey). The plane is now `min(1120px, 100vw)`. At 1440x900 Codey's reply sits inside the viewport and the verdict banner reaches the fold; at 1920 and 768 the verdict rows are visible |
| F3 | P2 | Assistant captures were weak and unreadable at about 28% scale | Partly fixed | Each capture is cropped to the one thing it proves (Codey's panel, the Tutor start screen, the Coach card). Each is shown at reading size in a fixed-height Assistant Cell. Still missing: a Tutor answer with a citation and Codey declining a request for a full solution (see Blockers) |
| F4 | P2 | 4-up grid of identical course cards with loud covers | Fixed | Hairline course rows in two columns with 8.5rem thumbnails; the title is first in the DOM and the meta line is drawn above it |
| F5 | P2 | Every course showed "Codementor Lecturer" | Fixed in UI | The house author account is hidden. Real lecturer names need catalogue data |
| F6 | P2 | The loop SVG was a faint generic stepper and was hidden on mobile | Fixed | Track at 1.5px and 28% white. Station 4 is an orange failing square with an ×; station 5 is the Codey glyph. An orange arc runs back to the editor. Below 900px the same track runs vertically down the left of the steps |
| F7 | P2 | The judge panel was buried in the roadmap section | Fixed | The judge panel follows the loop in one raised band; the 3-fact strip is gone |
| F8 | P2 | The mobile `details` menu stayed open over the target section and had no Esc | Fixed | Native popover. Verified at 375px: choosing an anchor closes it, Esc closes it, and focus returns to the trigger |
| F9 | P2 | No signup in the header below 520px | Fixed | The header button stays down to 360px |
| F10 | P2 | The mobile hero capture was illegible | Fixed | Gentler tilt (`rotateX(14deg) rotateY(-8deg) rotateZ(-3deg)`) and a 165vw plane from the gutter; code and verdict rows are readable |
| F11 | P2 | The group capture read as an inactive class: redaction hole, cut select, everything overdue | Partly fixed | The crop starts at the group's tabs, so the redaction hole and the cut select are gone. On phones the capture shows at reading size. "(Bản sao)" and the overdue August deadlines remain (see Blockers) |
| F12 | P3 | A 1px seam of capture text below the hero stage | Fixed in CSS | The overlay now extends 2px past the clip edge. No pixel-row scan was repeated; the After captures show no seam |
| F13 | P3 | The provenance dot was centred on a multi-line caption | Fixed | The dot aligns to the first line (`margin-top: calc((1lh - 6px) / 2)`) |
| F14 | P3 | The lede did not say that Codey is an AI | Fixed | "trợ lý AI Codey" |
| F15 | P3 | The lede stacked three claims in about 45 words | Partly fixed | Two claims now; still three lines at 1440 within the 38rem measure |
| F16 | P3 | The paid "Chọn Plus" button used the orange fill | Fixed | Every plan action is a quiet button |
| F17 | P3 | "Bảng giá" was ambiguous and there was no "Lộ trình" anchor | Fixed | Six anchors: Nền tảng, Trợ lý AI, Khóa học, Lộ trình, Nhóm học, Gói nhóm (no wrap; they fold into the menu below 1080px) |
| F18 | P3 | At 320x568 the primary CTA was below the fold | Fixed | Small-phone hero (2.125rem display, tighter top). See `after/320x568.png` |
| F19 | P3 | Stacked mobile CTAs had mismatched widths | Fixed | Full width below 520px |
| F20 | P3 | Touch targets were under 44px | Fixed | 2.75rem for footer links, billing-cycle segments, plan buttons, and the certificate input and button |
| F21 | P3 | Placeholder contrast was too low | Fixed in round 1 | |
| F22 | P3 | Tab accessible names ran all the tab text together | Fixed | `aria-labelledby` points at the name, `aria-describedby` at the "where" line |
| F23 | P3 | Switching tabs moved the page by about 270px | Fixed | A fixed-height cell; the Lecter panel matches the cell height plus its caption. Measured section heights 1028, 1028, 1036, 1028px, then the panel was trimmed by 0.4375rem to close the 8px gap |
| F24 | P3 | The loop heading repeated the step titles; generic facts row | Fixed | Heading: "Một vòng học khép kín, viết lại tới khi đạt."; facts row removed |
| F25 | P3 | Monotone section rhythm | Partly fixed | The loop band sits on Ground Raised. Groups and pricing are not merged, and no head is centred |
| F26 | P3 | Mobile pricing cards omitted absent features | Partly fixed | Every card lists every feature with a check or a minus. Still four stacked cards |
| F27 | P3 | No FAQ answer for "where do I start" | Fixed | A first FAQ item names a real free course, points to the Nhập môn Lập trình roadmap, and says nothing needs installing |
| F28 | P3 | Catalogue price oddities looked like test data | Partly fixed | The landing no longer shows roadmap totals. The prices themselves are catalogue data (see Blockers) |
| F29 | P3 | The nav does not show the current section | Open (accepted) | No scroll-spy added |
| F30 | P3 | The certificate error appeared only after submit, in brand orange | Fixed | Persistent helper line "Mã gồm đúng 10 chữ hoặc số."; the error is red (#F87171) with a warning glyph |

Also in round 2:

- **Whole Vietnamese words in headings:** `text-wrap: balance` was splitting words ("khép / kín", "vận / hành", "code / thật"). Those syllables are now joined with no-break spaces.
- **Fragments:** the course outline is shown at reading size, faded right and down. Single-column grids use `minmax(0, 1fr)`, so a wide capture cannot widen its column.
- **Assets:**
  - New served files: `hero-run`, `codey-reply`, `tutor-start`, `coach-card`, `course-outline`, `group-rows` (`public/landing/*.webp`).
  - The six earlier files were removed.
  - The crop table is in `design/landing-shots/README.md`.

## Icon system (all three apps)

- **Requested change:** the orange detail is now on by default in every CodeMentor glyph, not only on the current item.
- **Implementation:**
  - The accent stroke is `var(--cm-icon-accent, var(--icon-accent, currentColor))` (`packages/ui/src/icons.tsx`).
  - `--icon-accent` is #EA580C in light and #FB923C in dark (`packages/ui/src/theme.css`); the landing pins it to #FD6E01.
  - The activation rule and the now-meaningless `data-icon-accent` attributes are removed.
- **Verified:**
  - Specimens in client, lecturer and admin, light and dark: idle and active accents are rgb(234, 88, 12) in light and rgb(251, 146, 60) in dark.
  - Live signed-in client dashboard at 1280px: all 11 sidebar glyph accents compute to rgb(251, 146, 60).
- **Unchanged:** stroke 1.5, nav glyphs 20px, button icons 16px (md) and 14px (sm), disabled opacity 0.5, visible focus ring.

## Dashboard heading

The heading on `/dashboard` is now "Chào {tên}, hôm nay bạn muốn học gì nào?". Without a name it reads "Chào bạn, hôm nay muốn học gì nào?". Checked signed in: it wraps to two lines at 390px with no clipping.

## Technical audit (after round 2)

| Viewport | Horizontal overflow | CLS | LCP (ms) | Console errors |
|---|---|---|---|---|
| 1920x1080 | none | 0 | 244 | 0 |
| 1440x900 | none | 0 | 156 | 0 |
| 1024x768 | none | 0 | 272 | 0 |
| 768x1024 | none | 0 | 172 | 0 |
| 390x844 | none | 0 | 192 | 0 |
| 320x568 | none | 0 | 132 | 0 |

- **Links:** all 31 internal links and anchors resolve (200 or an existing id). The lecturer link (`localhost:3010` in development) is external and was not fetched.
- **Keyboard:** every stop shows a 2px #FD6E01 focus outline, and the order is logical: skip link, nav, hero, tabs, courses, ladder and so on.
- **Reduced motion:** animation is none and transitions are 0.01ms.
- **Images:**
  - Served through the Next optimizer at quality 90 (for example, the hero is about 76KB at w=1200).
  - The fragment images that are wider than their frame are clipped inside `overflow: hidden` frames by design.
  - The audit flags the visually hidden billing-cycle radios as 13x13 targets; their labels are the 44px targets.

## Checks

| Check | Result |
|---|---|
| `pnpm lint` | 0 errors, 40 warnings (all pre-existing, none in changed files) |
| `pnpm typecheck` | 10 of 10 tasks |
| `pnpm test` | 36 of 36 test files passed |
| `pnpm build` | client, lecturer and admin built; `/` is ISR at 5 minutes |

## Blockers and open items

1. **Lecter has no capture.** The demo account is an admin, not a lecturer or a group plan owner, so the Lecter tab shows a typographic panel.
2. **No capture proves the Tutor's citations.** The demo account belongs to no group with approved documents, so the Tutor capture is the start screen.
3. **Codey declining a request for a full solution is not captured.** This needs a new signed-in capture session (the user signs in; the capture script redacts the account).
4. **Group capture data.**
   - The demo group's first assignment is titled "(Bản sao)".
   - Every deadline is in August 2026, so every row reads "Quá hạn".
   - Fixing it means editing production data (titles and deadlines), which was not done. Then recapture the Bài tập or Tiến độ tab.
5. **Catalogue data**, to flag to an admin:
   - Every course's author is the house account "Codementor Lecturer".
   - The Nhập môn Lập trình roadmap totals 7.998.000 ₫, and the DSA roadmap 3.999.000 ₫ while the DSA course is free.
   - A test roadmap ("Tên mới", `test-ban-sua-lo-trinh-…`) is public on `/roadmaps`; the landing excludes it.
6. **Lecturer and admin glyphs were verified on specimens injected into their login pages**, not on live signed-in pages. The client was verified live.
7. **Smaller open findings:** F15 (the lede is still three lines at 1440), F25 (no merged or centred section), F26 (four stacked plan cards on phones) and F29 (no current-section indicator in the nav).
