"use client";

import { useEffect, useState } from "react";
import { useAdminApi } from "@/features/auth/admin-api";
import { coursesApi } from "@/lib/api";

/**
 * Duyệt khóa học đã công khai luôn bài code bên trong, nên gỡ khóa phải hỏi về chúng. Không có bài
 * nào chỉ khóa này dùng, hoặc không tải được, thì không hiện gì: khóa vẫn gỡ được như cũ.
 */
export function ExerciseTakedown({
  courseId,
  checked,
  onChange,
}: {
  courseId: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const request = useAdminApi();
  const [found, setFound] = useState<{ titles: string[]; learners: number } | null>(null);

  useEffect(() => {
    let alive = true;
    coursesApi
      .references(request, courseId)
      .then((refs) => {
        if (!alive) return;
        setFound({
          titles: refs.exercises.map((exercise) => `“${exercise.title}”`),
          learners: refs.blockers.find((blocker) => blocker.kind === "learner")?.count ?? 0,
        });
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [request, courseId]);

  if (!found || found.titles.length === 0) return null;
  if (found.learners > 0) {
    return (
      <span className="mt-2 block">
        {found.titles.length} bài code đi kèm vẫn công khai, vì {found.learners} học viên của khóa còn cần để học tiếp:{" "}
        {found.titles.join(", ")}.
      </span>
    );
  }
  return (
    <label className="mt-2 flex items-start gap-2 text-foreground">
      <input
        checked={checked}
        className="mt-0.5 size-4 shrink-0 accent-primary"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
      <span>
        Đưa cả {found.titles.length} bài code chỉ khóa này dùng ra khỏi kho luyện tập: {found.titles.join(", ")}.
      </span>
    </label>
  );
}
