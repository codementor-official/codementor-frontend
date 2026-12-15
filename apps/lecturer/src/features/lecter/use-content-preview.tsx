"use client";

import { useCallback, useState } from "react";
import { DocumentPreviewModal, type AttachmentKind } from "@codementor/ui";
import { formatBytes } from "@codementor/utils";
import { api } from "@/lib/api";

const STUDIO: Record<Exclude<AttachmentKind, "document">, string> = {
  exercise: "exercises",
  course: "courses",
  roadmap: "roadmaps",
};

/**
 * Bấm một mục đính kèm trong khung Lecter: tài liệu mở xem nhanh ngay tại chỗ, còn bài code,
 * khóa học, lộ trình mở studio của nó ở tab mới — để không đánh mất hội thoại đang dở.
 */
export function useContentPreview() {
  const [doc, setDoc] = useState<{ id: string; title: string } | null>(null);

  const open = useCallback((item: { kind: AttachmentKind; id: string; title: string }) => {
    if (item.kind === "document") setDoc(item);
    else window.open(`/${STUDIO[item.kind]}/${encodeURIComponent(item.id)}/studio`, "_blank", "noopener");
  }, []);

  const modal = (
    <DocumentPreviewModal
      open={doc !== null}
      title={doc?.title ?? "Tài liệu"}
      onClose={() => setDoc(null)}
      load={async () => {
        const [meta, signed] = await Promise.all([api.aiDocuments.get(doc!.id), api.aiDocuments.downloadUrl(doc!.id, true)]);
        return {
          url: signed.url,
          docType: meta.docType,
          meta: `${meta.docType.toUpperCase()} · ${formatBytes(meta.sizeBytes)}`,
        };
      }}
    />
  );
  return { open, modal };
}
