---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/features/landing"]
---

# Surface brief: Landing page

- **Target:** `apps/client/src/app/page.tsx` and `apps/client/src/features/landing/*`
- **Mode:** Persuade
- **Status:** built 2026-12-11 on HEAD (`d20de74`) after the working tree was rolled back.

## Scope, audience, job
- **Visitor:** a Vietnamese learner who is new to CodeMentor (see PRODUCT.md › Users).
- **Primary action:** "Bắt đầu học miễn phí" (`/signup`).
- **Secondary actions:**
  - "Khám phá nền tảng" (`#nen-tang`).
  - Open a course or roadmap.
  - Plans: `/workspace` for Free, and checkout for paid plans.
  - Certificate verification: `/certificates/[code]`.

## Pinned direction (user, 2026-12-11)
The user pinned "Linear-inspired Product-led Minimalism × CodeMentor Orange":
- A premium developer platform.
- A dark neutral ground, subtle borders and negative space.
- Brand orange `#FD6E01`, with `#EA580C` and `#C2410C` as UI variants.
- A left-aligned hero with "Bắt đầu học miễn phí" and "Khám phá nền tảng".
- A large angled product showcase under the hero, built with CSS perspective, rotation, a border and a gradient mask.

Only real screenshots are allowed. No stock images, no AI images, no mock-ups.

This pin replaces the light-first, straight-on direction recorded in the first DESIGN.md.

## Proof used
**Real captures** of the local app, taken through Playwright from a demo account (admin) on 2026-12-11. Originals are in `apps/client/design/landing-shots/` and the WebP versions in `public/landing/`. They show:
- `/solve` with a real buggy attempt, a real judge run (2/4 tests passing) and Codey's real reply;
- the `/ai-tutor` empty state;
- the dashboard with AI Coach;
- the `/courses/[id]` page for Python cơ bản;
- a public group's "Bài tập" tab.

**Public API data:**
- Courses, picked by `FEATURED_COURSE_SLUGS`, with the API filling any gap.
- Roadmaps, picked by `FEATURED_ROADMAP_SLUGS`. This list also keeps the public test roadmap `test-ban-sua-lo-trinh-…` off the page.
- Plans, from `/workspace-billing/plans`.

**Product facts from the code:**
- 8 judge languages and the judge's verdict labels.
- VNPAY/MoMo payments, renewed manually.
- Certificate codes are 10 characters.

**Not used** (user decision): evaluation figures.

## Redactions in captures
- The account name became "Học viên" and the avatar initials became "HV".
- The Next.js dev badge was hidden.
- On the group page, these admin-only parts were removed:
  - the read-only warning banner;
  - the "admin is viewing" banner and its role chip;
  - the "Gỡ" moderation buttons;
  - an error toast;
  - the cover image, which carried the owner's handle.

No member names appear in any capture.

## Blockers
- **Lecter:** not captured, because the demo account is neither a lecturer nor a group owner on a plan with `advanced_assignments`. The landing page describes Lecter in text only, with no mock-up.
- **Trợ lý AI:** captured only in its empty state, because the account belongs to no group.

## Direction contract

**THESIS:** The page opens on CodeMentor's real solve screen at an angle. A learner's attempt fails two tests and Codey answers with review questions, not a solution, so the mechanism is visible before any paragraph. It refuses the SaaS template: no split hero, stat row, icon-tile grid, bento or testimonial wall.

**OWN-WORLD:**
- Dark neutral ground `#0A0A0B`, hairlines at `rgb(255 255 255 / .08)`, ink `#F4F4F5` and muted `#A1A1AA`.
- Be Vietnam Pro, with headroom for diacritics.
- Mentor Orange `#FD6E01` appears only as a mark: the primary button (dark label), the active assistant's glyph accent on a tint row, the Codey station and the return arc of the loop, the "Có test chưa đúng" verdict row, and the recommended plan's top rule.
- Product screenshots carry the imagery. Each section is a different composition:
  - a drawn loop track;
  - an assistant tablist with a screenshot;
  - a course row;
  - a roadmap ladder with the judge specification;
  - a screenshot with a capability list;
  - a comparison table;
  - an accordion.

**STORY:**
- *Understand:* code gets graded, and the assistants point instead of answering.
- *Believe:* real captures, real catalogue data, real plan prices, and limits stated plainly.
- *Act:* sign up free; along the way, open a course or roadmap, start a group or compare plans.

**FIRST VIEWPORT:**

*Desktop, 1440×900:*
- A 64px nav: logo, five anchors, "Đăng nhập", and an orange "Bắt đầu học".
- The headline on 2 lines at 76px.
- A lede of 3 lines.
- Two CTAs.
- The angled `/solve` screenshot, `rotateX(30) rotateY(-12) rotateZ(-6)`, rising to the right from about y 380 and fading out by 66% of its height.

*Mobile, 390×844:*
- The headline on 3 lines.
- The CTAs stacked.
- The plane shifted to show the editor, the verdicts and Codey.

**FORM:** `seed: none (pinned)`. The direction is pinned by the user's words: "Linear-inspired Product-led Minimalism × CodeMentor Orange", "Nền tối trung tính", "Tạo hiệu ứng ảnh nghiêng giống Linear bằng CSS perspective, rotate, subtle border và gradient mask."

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
