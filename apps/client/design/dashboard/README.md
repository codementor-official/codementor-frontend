# Learner dashboard: before and after

Real captures of `/dashboard` from the client dev build (`localhost:3000`) against the environment's
public API, taken 2026-12-11 with Chrome driven by Playwright over CDP. The account is a learner demo
account signed in by its holder; its display name is replaced with "Học viên" in the page before each
capture. Nothing here is a mock-up.

| File | What |
|---|---|
| `before/before-1440-light-first.png`, `before-1440-light-full.png` | The previous layout, 1440 px |
| `before/before-390-light-*.png` | The previous layout on a phone |
| `before/before-1440-light-activity.png` | The previous activity chart |

The `*-full.png` captures are made by expanding the shell's inner scroll container. Recharts
measures its container while that happens, so the activity chart can appear empty in a full-page
capture; the `*-activity.png` files show the chart as it renders on the page.

The "after" captures were taken from intermediate versions during the redesign (several colour
directions were tried and rejected) and no longer match the shipped page, so they were not kept.
Capture them again from the deployed page with the flow above when needed.
