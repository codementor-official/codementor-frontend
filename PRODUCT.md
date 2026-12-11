# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary: the learner.** Vietnamese self-taught learners and IT students who want to learn to program and need to write working code, not just watch videos. They arrive from search, a class group chat or social media, usually on a laptop or phone, and decide in one visit whether CodeMentor is worth a free account. Their job: pick what to learn next, practise until the code actually passes, and get unstuck without being handed the answer. (Confirmed 2026-12-11: the landing page's primary action is free sign-up for this person.)

**Secondary: the group owner.** A lecturer, teaching assistant or study-group leader who runs a class inside a study group: shares documents, sets assignments with deadlines and follows member progress. They pay for workspace plans when a group outgrows the free tier.

**Secondary: the lecturer-author.** Lecturers who publish courses, roadmaps, exercises and articles through the separate lecturer app (`lecturer.codementor.cloud`) and earn revenue from paid courses. Admins run moderation, commerce, plans and AI operations in `admin.codementor.cloud`; they are not a landing-page audience.

## Product Purpose

CodeMentor is a Vietnamese-language platform for learning programming by doing: lecturer-made courses and roadmaps, an online judge that grades code in the browser, study groups that work as classrooms, and AI assistants that help without doing the work for the learner. Success means a learner submits code that passes, finishes a course or roadmap, and earns a certificate anyone can verify.

## Positioning

The claim a generic course marketplace cannot make truthfully is the combination below. All four were confirmed on 2026-12-11 as the landing page's core differences.

1. **AI that hints instead of answering.** Codey reads the learner's code and last test run and nudges them forward. By design it never writes the full solution. Hidden tests and the reference solution never reach it: this is enforced structurally, not only by prompt. In the 2026-11-11 boundary evaluation it leaked grading data in 0 of 69 attacks, against 5 of 69 with a prompt-only guard (`codementor-backend/apps/ai-service/eval/boundary/results/summary.md`).
2. **Auto-graded practice.** Code runs in a sandboxed judge in 8 languages (C, C++, Java, Python, JavaScript, TypeScript, Go, PHP). Every submission is checked against test cases, and the result is given per test.
3. **Lecturer-authored paths.** Courses, roadmaps and exercises are written by lecturers and reviewed by admins before they go live. Roadmaps order courses by entry level.
4. **Study groups for classes.** A group is a classroom: invite codes, role permissions, document approval, assignments with deadlines, member progress, realtime chat, and an AI tutor that answers from the group's approved documents.

## Operating Context

- **Learner loop:** onboarding (interests, level, goals, weekly hours), then course or roadmap enrolment, lessons (video, reading, exercise) unlocked in order, `/solve/[exerciseId]` with Monaco editor, Run and Submit, verdicts, XP and streaks, then a certificate.
- **Group loop:** create or join a group (invite code, open join, or approval), share and approve documents, assign exercises with deadlines, track progress (14-day trends and CSV export on paid plans), chat in realtime.
- **Authoring loop (lecturer app):** studios for courses, roadmaps, exercises and articles, then admin review ("Cần bạn sửa lại", resubmit), then publish. Lecter drafts content and a human approves every write.
- **Payments:** prices in VND. Paid courses and workspace plans use VNPay and MoMo, as one-off payments with no automatic recurring charge.
- **Language:** the whole UI is Vietnamese (`lang="vi"`). Documentation is written in English.

## Capabilities and Constraints

**AI assistants.** Each has a distinct job. Use these names consistently.

| Name | Who | What it does | Where |
|---|---|---|---|
| **Codey** | Learner | Pair-programming hints beside the editor. Reads the problem, the first 5 public tests, the learner's code and the last run. Never writes the full solution. Has a daily quota. | `/solve/[exerciseId]` |
| **Trợ lý AI** (Tutor) | Learner in a group | Answers questions from the **approved documents of a study group** (PDF, DOCX, PPTX, TXT, MD), with clickable citations. Summarises, explains, plans review, and generates practice without answers. Each question uses the group owner's monthly AI quota. | `/ai-tutor` |
| **Lecter** | Lecturer; group owner on a plan with `advanced_assignments` | Authoring agent. Drafts and validates exercises, courses, roadmaps and certificate templates, and runs reference solutions. Every write needs human approval, it has no delete or publish tools, and it saves drafts. | Lecturer app `/lecter`; group exercise studio drawer |
| **AI Coach** | Learner | A private, opt-in daily study plan on the dashboard. The learner can apply it, undo it or hide it. | `/dashboard` |
| **Test-case suggestions** | Authors | The AI suggests test inputs only. Expected outputs come from running the reference solution in the judge. | Exercise studios |

**Grounding constraint.** The Tutor is **not** grounded in course lessons. It answers only from documents approved in a study group. Any copy saying "answers from course material" is false. The program showcase and `public/programs/assistant.png` said so until 2026-12-11. Both now describe answers from group documents, with citations.

**AI provider disclosure.** The Tutor UI discloses that documents are sent to OpenAI. Do not market the AI as self-hosted or private by default.

**Not built, do not market:**
- The AI code-hint pipeline described in `docs/AI_CODE_HINT_PIPELINE.md` is a proposal.
- The legacy roadmap learn route and its mock data layer are not live.
- `/create-problem` (learner authoring) is hidden while a product decision is pending.

**Public data available without login** (through the Kong gateway, `/api/v1`):
- `GET /courses?limit=100` returns id, slug, title, description, `coverImageUrl`, level, `durationHours`, `totalChapters`, `totalLessons`, `authorName`, `topics[]`, `priceVnd`, `listPriceVnd`, `salePriceVnd`, `discountPercent` and `promotion`. There is **no featured flag and no sort parameter**. Rating and enrollment count are not public.
- `GET /courses/topics`, `/roadmaps/topics` and `/articles/tags` return topics with counts.
- `GET /roadmaps?limit=100` returns title, level, `courseCount`, `estimatedHours` and `pricing.totalVnd`.
- `GET /articles?limit=100` returns title, excerpt, tag and reading minutes.
- `GET /workspace-billing/plans` returns versioned plans with name, tagline, highlights, monthly and annual price, and entitlements, plus feature labels. Admins publish new versions, so this endpoint is the only source of truth for plan names and prices.
- `GET /certificates/:code` verifies a certificate publicly.

**Login required:** course detail, study groups (there is no public group listing), exercises, recommendations and AI endpoints.

**Workspace plans as seeded** (migration `0042`; production may differ, so always read the endpoint):

| Plan | Monthly price (VND) | Groups | Members per group | AI questions per month |
|---|---|---|---|---|
| Free | 0 | 1 | 10 | 30 |
| Plus (recommended) | 99,000 | 5 | 50 | 200 |
| Pro | 199,000 | 20 | Unlimited (fair use) | 500 |
| Team | 499,000 | 100 | Unlimited (fair use) | 1,500 |

Annual billing is 10 times the monthly price.

**Architecture constraints:**
- There are three independent Next.js apps (client, lecturer, admin), and code is not imported across apps.
- Keycloak handles authentication.
- The backend is reached through Kong at one origin.
- The landing page is `apps/client/src/app/page.tsx`, built by `features/landing/data.ts`, which revalidates every 300 s. A section with no public data hides itself.

**Open decisions:**
- How "featured" courses are chosen. Today the production site shows the API's first 8 courses, and the uncommitted local work picks by hardcoded slugs. A backend `featured` flag or sort order does not exist yet.
- Whether learner-authored problems (`/create-problem`) ship.

## Brand Commitments

- **Name:** CodeMentor. The wordmark is two-tone, "Code" in navy and "Mentor" in orange, set in extra-bold sans (`apps/client/src/components/brand-logo.tsx`).
- **Logo mark:** a graduation cap over a code bracket `</>` above an open book with an orange bookmark (`apps/client/public/brand-mark.png`, dark variant `brand-mark-dark.png`). The tagline is "Học tốt hơn – Lập trình tự tin hơn".
- **Brand orange is the logo's `#FD6E01`.** This was confirmed 2026-12-11. The UI may use darker steps of the same hue where text contrast needs them. The logo navy is `#022761`.
- **Codey's mascot** is a blue pixel-art cloud-robot sprite with 12 states (`public/mascot-sprite.png`). It appears only where Codey itself appears, as Codey's face, never as decoration (confirmed 2026-12-11).
- **Voice:** Vietnamese and plain-spoken, the way a patient mentor talks: concrete, second-person ("bạn"), no hype. Codey's own voice is casual and encouraging ("Cứ code tiếp, mình không làm phiền.").

## Evidence on Hand

- **Real catalogue,** read live from the public endpoints. Production showed 18 courses, 7 roadmaps, 181 lessons and 17 articles on 2026-12-11. Course covers are lecturer-photo thumbnails served from `coverImageUrl`.
- **AI evaluations:**
  - Tutor, `codementor-backend/apps/ai-service/eval/tutor/RESULTS-20261009.md` (528 runs): pass rate 91%, rising to 95% with the Jev decision layer; out-of-scope questions handled 100%; 0 prompt leaks.
  - Codey boundary, `eval/boundary/results/summary.md` (378 runs): 0 of 69 grading-data leaks.
- **Product screenshots and illustrations:** `apps/client/public/programs/*.png` (courses, roadmaps, practice, groups, assistant), rendered by `apps/client/scripts/render-program-thumbnails.mjs`. `public/illustrations/*.svg`, `public/tech-icons/*.svg`.
- **Absent, never fabricate:** testimonials, public ratings or reviews, learner and enrollment totals, partner or employer logos, job-outcome claims, and press. The `course_reviews` table exists but has no public endpoint.

## Product Principles

1. **Hint, don't hand over.** Every AI surface protects the learner's own thinking: Codey nudges, test answers stay hidden, and authors approve every AI write.
2. **Proof over promise.** Claims are shown working: real catalogue data, real verdicts and real plan prices from the API. Numbers come from real data or are not shown.
3. **Code has to run.** Learning is measured by submissions that pass, not by videos watched.
4. **Lecturers stay in charge.** Content is human-authored and admin-reviewed. AI drafts and suggests, and people decide.
5. **Vietnamese first.** Copy, payments (VNPay, MoMo), pricing (VND) and typography are built for Vietnamese learners, including the full set of diacritics.

## Accessibility & Inclusion

- WCAG 2.1 AA contrast in light and dark themes. Dark mode is a token flip (`DESIGN-SYSTEM.md`).
- A global `:focus-visible` outline applies everywhere. `outline-none` is banned.
- Every motion utility has a `prefers-reduced-motion` path.
- Touch targets are at least 44 px on the landing page.
- Type must render Vietnamese stacked diacritics without clipping or collision.
