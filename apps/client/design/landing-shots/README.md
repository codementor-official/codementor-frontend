# Landing page screenshots: originals

These are real captures of the CodeMentor client app, used on the landing page (`apps/client/src/app/page.tsx`). They are not mock-ups or generated images. The optimized copies served to visitors are in `apps/client/public/landing/*.webp`.

## How they were made

| | |
|---|---|
| Captured | 2026-12-11 |
| App | `pnpm dev:client` at `http://localhost:3000`, on `main` at `d20de74`, with the icon-system standard applied |
| API | The environment's normal public API |
| Browser | Chrome driven by Playwright over CDP |
| Viewport | 1600×1000 at device scale factor 2, so the files are 3200 px wide |
| Theme | The app's own dark theme |
| Account | A demo account, signed in by the account holder; the agent never typed any credentials |

## Redactions

These were applied in the page before each capture:

- The account's display name was replaced with "Học viên", and its initials with "HV". The avatar image was hidden.
- The Next.js development badge was hidden.
- `group-assignments.png` was captured as an admin. These admin-only parts were removed so that the image matches what a member sees: the read-only and "admin is viewing" banners, the role chip, the "Gỡ" moderation buttons, an error toast, and the group cover (it showed the owner's handle). No member names are visible.

## Files

| File | Route | Notes |
|---|---|---|
| `solve-codey.png` | `/solve/76229b41-…` (Tìm kiếm nhị phân) | A real buggy attempt (`while lo < hi`), a real judge run (2/4 passed), and Codey's real reply to "Vì sao test của mình chưa đạt?". The editor/result split was dragged up so the verdicts sit mid-frame |
| `ai-tutor.png` | `/ai-tutor` | The empty state: the account belongs to no group |
| `dashboard.png` | `/dashboard` | The AI Coach card; `coach-card.webp` is cropped to that card |
| `course-detail.png` | `/courses/4519c2a4-…` (Python cơ bản) | |
| `group-assignments.png` | `/workspace/workspace-demo-klt`, Bài tập tab | Public group; admin-only parts removed as listed above |

## WebP encoding

```bash
cwebp -q 82 -m 6 -sharp_yuv -crop x y w h <file>.png -o ../../public/landing/<name>.webp
```

The served files and their sources:

| Served file | Source | Crop (`-crop x y w h`) |
|---|---|---|
| `hero-run.webp` | `solve-codey.png` | `1058 180 2142 1270`: the editor from line 1, the judge's results and Codey's reply |
| `codey-reply.webp` | `solve-codey.png` | `2154 120 1046 1180`: Codey's panel only |
| `tutor-start.webp` | `ai-tutor.png` | `1240 330 1710 770`: the start screen's heading and shortcuts |
| `coach-card.webp` | `dashboard.png` | `529 1177 1640 280`: the AI Coach card |
| `course-outline.webp` | `course-detail.png` | `500 120 1980 1120`: the outline column, without the purchase panel |
| `group-rows.webp` | `group-assignments.png` | `520 290 1318 1350`: from the group's tabs down, so the redacted avatar is not in frame |

The landing shows every capture at its reading size (half its pixel width, since captures are 2x) or larger: crop to the one thing a capture proves rather than shrinking a full screen.

When you replace a screenshot, give the served file a new name. The Next image optimizer caches by URL, so a file reused under the same name keeps showing the old picture.
