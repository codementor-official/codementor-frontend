import { ReactNode } from "react";

type Tone = "neutral" | "navy" | "primary" | "accent" | "success" | "danger" | "ai" | "brown";

const toneClasses: Record<Tone, string> = {
  neutral: "bg-border-soft text-text",
  navy: "bg-navy text-on-ink",
  primary: "bg-primary text-on-ink",
  accent: "bg-accent-tint text-accent",
  success: "bg-success-tint text-success",
  danger: "bg-danger-tint text-danger",
  ai: "bg-ai-tint text-ai",
  /** Reserved for the "Chủ nhóm" role badge only — see docs/DESIGN_TOKENS.md. */
  brown: "bg-brown-tint text-brown",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-sm px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export type Difficulty = "Cơ bản" | "Trung bình" | "Trung cấp" | "Nâng cao";

const difficultyTone: Record<Difficulty, Tone> = {
  "Cơ bản": "neutral",
  "Trung bình": "primary",
  "Trung cấp": "primary",
  "Nâng cao": "navy",
};

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return <Badge tone={difficultyTone[difficulty]}>{difficulty}</Badge>;
}
