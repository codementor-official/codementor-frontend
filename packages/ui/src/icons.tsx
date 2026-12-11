import { forwardRef, type SVGProps } from "react";

type GlyphProps = SVGProps<SVGSVGElement> & { size?: number | string };

/**
 * CodeMentor glyphs: the places and things of this product (courses, roadmaps, Codey…).
 * Actions and states (close, add, check, loading) come from Phosphor instead.
 *
 * Every glyph is drawn the way Phosphor "regular" is, so the two families sit together:
 * a 24-unit grid, a 1.5-unit round-capped stroke, live area 3–21. One identifying detail
 * is always drawn in the brand orange (`--icon-accent` from theme.css: #ea580c light,
 * #fb923c dark). A surface re-points it by setting `--icon-accent` (the landing sets #fd6e01),
 * or one glyph with `--cm-icon-accent`. See .interface-design/system.md.
 */
function glyph(name: string, outline: string, accent: string) {
  const Icon = forwardRef<SVGSVGElement, GlyphProps>(function Glyph({ size = "1em", ...props }, ref) {
    // An icon that carries its own label is content; every other glyph is decoration.
    const labelled = props["aria-label"] != null || props["aria-labelledby"] != null;
    return (
      <svg
        aria-hidden={labelled ? undefined : true}
        role={labelled ? "img" : undefined}
        focusable="false"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
        ref={ref}
      >
        <path d={outline} />
        <path d={accent} stroke="var(--cm-icon-accent, var(--icon-accent, currentColor))" />
      </svg>
    );
  });
  Icon.displayName = name;
  return Icon;
}

/** Rounded rectangle as a path, so a glyph stays two paths: outline and accent. */
const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
  `h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const ring = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

// ── Learning ──────────────────────────────────────────────────────────────
/** Open book with the logo's bookmark. */
export const Course = glyph(
  "Course",
  "M12 7c-1.9-1.5-4.6-2.1-9-2v13c4.4-.1 7.1.5 9 2 1.9-1.5 4.6-2.1 9-2V5c-4.4-.1-7.1.5-9 2z M12 7v13",
  "M15.5 5.4V10l1.5-1.1 1.5 1.1V5.1",
);
/** An ordered path from a start to a goal. The goal is the accent. */
export const Roadmap = glyph(
  "Roadmap",
  `${ring(5.5, 18.5, 2)} M7.5 18.5h7a3.25 3.25 0 0 0 0-6.5h-5a3.25 3.25 0 0 1 0-6.5h7`,
  ring(18.5, 5.5, 2),
);
/** Editor window with a prompt; the cursor is where the learner writes. */
export const Practice = glyph(
  "Practice",
  `${box(3, 4, 18, 16, 2)} M3 8.5h18 M7.5 12l2.5 2.25-2.5 2.25`,
  "M12.5 16.5h4",
);
/** Graded test rows: two pass, the failing one is the mark. */
export const Judge = glyph(
  "Judge",
  "M10.5 6.5h10 M10.5 12h10 M10.5 17.5h10 M3.5 6.5l1.75 1.75 3-3.25 M3.5 12l1.75 1.75 3-3.25",
  "M4 16l3 3 M7 16l-3 3",
);
export const Article = glyph(
  "Article",
  `${box(4, 3, 16, 18, 2)} ${box(8, 6.5, 8, 4.5, 1)} M8 17.5h5`,
  "M8 14.5h8",
);
export const Certificate = glyph(
  "Certificate",
  "M13.5 18H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4.5 M7 8.5h10 M7 12h5 M15.75 17.5 15 21.5l2.5-1.25 2.5 1.25-.75-4",
  ring(17.5, 15, 2.75),
);
export const Saved = glyph("Saved", "M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-3.75L6 21z", "M9.5 7.5h5");
export const Receipt = glyph(
  "Receipt",
  "M5 3h14v18l-2.33-1.5L14.33 21 12 19.5 9.67 21l-2.34-1.5L5 21z M8.5 7.5h7 M8.5 11h4.5",
  "M12.5 15h3",
);
export const Explore = glyph("Explore", ring(12, 12, 9), "M15.5 8.5l-2 5-5 2 2-5z");
export const Dashboard = glyph("Dashboard", `${box(3, 4, 18, 16, 2)} M9 4v16`, "M12.5 15l2-2.5 2 1.5 2.5-3");
export const Group = glyph(
  "Group",
  `${ring(9, 8.5, 3.5)} M2.5 20c.4-3.6 3-5.5 6.5-5.5s6.1 1.9 6.5 5.5`,
  "M15 5.2a3.5 3.5 0 0 1 0 6.6 M17.5 14.9c2 .7 3.2 2.4 3.5 5.1",
);
export const Profile = glyph("Profile", `${box(4, 3, 16, 18, 2)} M8 17.5c.6-2 2.2-3 4-3s3.4 1 4 3`, ring(12, 10, 2.5));

// ── Assistants: each named assistant has its own face ────────────────────
/** Codey, the pair programmer beside the editor: a screen face with a prompt eye. */
export const Codey = glyph(
  "Codey",
  `${box(4, 5.5, 16, 13, 4)} M2.25 10.5v3 M21.75 10.5v3 M8.5 9.75 11 12l-2.5 2.25`,
  "M13.5 14h2.75",
);
/** Trợ lý AI answers from a group's documents: the cited passage is the mark. */
export const Tutor = glyph(
  "Tutor",
  "M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H12l-4.5 4.5V16h-1A2.5 2.5 0 0 1 4 13.5z M11 7.5h5.5 M11 11.5h3.5",
  "M8 7v5",
);
/** Lecter, the authoring agent: a pen nib whose ink is the mark. */
export const Lecter = glyph(
  "Lecter",
  "M9.25 7V5h5.5v2 M7.5 7h9l1.25 5L12 19.5 6.25 12z M12 19.5v-5.75",
  ring(12, 12.25, 1.5),
);
/** AI Coach: today's plan, first step done. */
export const Coach = glyph(
  "Coach",
  `${box(4, 3, 16, 18, 2.5)} M11 8.5h5 M11 12.5h5 M11 16.5h3.5 M8 12.5h.01 M8 16.5h.01`,
  "M7 8.5l1 1 2-2.25",
);
export const Author = glyph(
  "Author",
  "M4 20l1-4.25L15.75 5a2.1 2.1 0 0 1 3 0l.25.25a2.1 2.1 0 0 1 0 3L8.25 19z M13.75 7 17 10.25",
  "M13 20.5h7",
);

// ── Operations ────────────────────────────────────────────────────────────
export const Moderate = glyph(
  "Moderate",
  "M12 3l7.5 2.75v5.75c0 4.4-3.1 7.75-7.5 9.5-4.4-1.75-7.5-5.1-7.5-9.5V5.75z",
  "M9 12l2 2 4-4.25",
);
export const Report = glyph("Report", "M3.5 3.5v17h17 M8 16.5v-4 M12 16.5V7", "M16 16.5V10");
export const Wallet = glyph(
  "Wallet",
  "M19.5 7.5h-14a2 2 0 0 1 0-4h12 M3.5 5.5v13a2 2 0 0 0 2 2h14v-6 M19.5 11V7.5",
  "M20.5 11h-4a1.75 1.75 0 0 0 0 3.5h4z",
);
export const Revenue = glyph("Revenue", "M3.5 3.5v17h17 M7 15.5l4-4.5 3 2.5", "M14 13.5 19.5 7 M16 7h3.5v3.5");
export const Offer = glyph(
  "Offer",
  `M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.1 8.1a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7z ${ring(8, 8, 1.25)}`,
  "M10.5 15 15 10.5",
);
export const Plan = glyph("Plan", "M7 4h10l4 5-9 11L3 9z M3 9h18", "M9 9l3 11 3-11");
export const Pulse = glyph("Pulse", box(3, 4, 18, 16, 2), "M6.5 12.5H9l1.75-3.5 2.5 6 1.75-3.5h2.5");
export const Flag = glyph(
  "Flag",
  "M5 21V3.5",
  "M5 4.5c3-1.5 5.5 1.5 8 0s4.5-1 6 0V13c-1.5-1-3.5-1.5-6 0s-5 1.5-8 0",
);
export const Journal = glyph(
  "Journal",
  `${box(5, 3, 15, 18, 2)} M9 3v18 M3.5 7.5h3 M3.5 12h3 M3.5 16.5h3`,
  "M12 8h4.5 M12 11.5h3",
);
export const Settings = glyph(
  "Settings",
  "M4 7h7 M15 7h5 M4 12h3 M11 12h9 M4 17h9 M17 17h3",
  "M13 5v4 M9 10v4 M15 15v4",
);
export const Document = glyph(
  "Document",
  "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z M14 3v5h5",
  "M8.75 12.5h6.5 M8.75 16h4",
);

// ── Topic categories (Nền tảng, Web, Hệ thống, CSDL, Thuật toán, Dữ liệu & AI) ──
export const Foundation = glyph(
  "Foundation",
  `${box(3, 12, 8, 8, 1)} ${box(13, 12, 8, 8, 1)} ${box(8, 3, 8, 6.5, 1)}`,
  "M10.75 6.25h2.5",
);
export const Web = glyph(
  "Web",
  `${box(3, 4, 18, 16, 2)} M3 8.5h18`,
  "M10 12l-2.25 2.25L10 16.5 M14 12l2.25 2.25L14 16.5",
);
export const System = glyph(
  "System",
  `${box(3, 4, 18, 6.5, 1.5)} ${box(3, 13.5, 18, 6.5, 1.5)} M6.5 7.25h.01 M6.5 16.75h.01`,
  "M15.5 7.25H18 M15.5 16.75H18",
);
export const Database = glyph(
  "Database",
  "M4 6c0-1.66 3.58-3 8-3s8 1.34 8 3-3.58 3-8 3-8-1.34-8-3z M4 6v12c0 1.66 3.58 3 8 3s8-1.34 8-3V6",
  "M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3",
);
export const Algorithm = glyph(
  "Algorithm",
  `${box(9.5, 3, 5, 4, 1)} M12 7v3.5 M6 14v-3.5h12V14 ${box(3.5, 14, 5, 5, 1)}`,
  box(15.5, 14, 5, 5, 1),
);
export const Data = glyph(
  "Data",
  `${box(6, 6, 12, 12, 2)} M9.5 3v3 M14.5 3v3 M9.5 18v3 M14.5 18v3 M3 9.5h3 M3 14.5h3 M18 9.5h3 M18 14.5h3`,
  box(9.75, 9.75, 4.5, 4.5, 0.75),
);
