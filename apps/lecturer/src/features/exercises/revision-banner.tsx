"use client";

import { useEffect, useState } from "react";
import { Card } from "@codementor/ui";
import { RevisionChangesTable, exerciseRevisionChanges, type Exercise } from "@codementor/solve";
import { api } from "@/lib/api";

/**
 * Bài đang công khai có bản sửa chưa duyệt: học viên vẫn làm bản cũ. Giảng viên từng thấy 3 ngôn
 * ngữ trong studio mà học viên chỉ thấy 2, không có gì giải thích vì sao. Khối này nói rõ học viên
 * đang thấy bản nào và bản sửa khác ở đâu.
 *
 * `revision` là bản ĐÃ LƯU (không phải nháp đang gõ): cái học viên sẽ thấy sau khi admin duyệt.
 */
export function RevisionBanner({ revision }: { revision: Exercise }) {
  const [live, setLive] = useState<Exercise | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    api.exercises
      .getLive(revision.id)
      .then((result) => !cancelled && setLive(result))
      .catch(() => !cancelled && setLive(null));
    return () => {
      cancelled = true;
    };
  }, [revision.id, revision.updatedAt]);

  if (live === undefined) return null;
  const changes = live ? exerciseRevisionChanges(live, revision) : [];
  return (
    <Card className="mb-3 border-warning/40 bg-warning/5 p-3 text-sm">
      <p className="font-medium">Học viên đang làm bản đã duyệt</p>
      <p className="mt-1 text-xs text-muted-foreground">
        Bản sửa dưới đây chỉ tới học viên sau khi bạn gửi duyệt lại và admin duyệt.
      </p>
      {changes.length > 0 && (
        <div className="mt-2">
          <RevisionChangesTable changes={changes} />
        </div>
      )}
    </Card>
  );
}
