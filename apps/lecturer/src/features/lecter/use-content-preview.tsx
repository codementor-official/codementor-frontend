"use client";

import { useCallback, useState } from "react";
import { DocumentPreviewModal, type AttachmentKind } from "@codementor/ui";
import { formatBytes } from "@codementor/utils";
import { api } from "@/lib/api";
import { ContentDetailDrawer, type DetailTarget } from "@/features/content-detail/content-detail";

/**
 * Bấm một mục đính kèm trong khung Lecter: tài liệu mở xem nhanh trong hộp thoại, còn bài code,
 * khóa học, lộ trình mở drawer chi tiết — studio mở ở tab mới từ drawer, để không đánh mất hội
 * thoại đang dở.
 */
export function useContentPreview() {
  const [doc, setDoc] = useState<{ id: string; title: string } | null>(null);
  const [detail, setDetail] = useState<DetailTarget | null>(null);

  const open = useCallback((item: { kind: AttachmentKind; id: string; title: string }) => {
    if (item.kind === "document") setDoc(item);
    else setDetail({ kind: item.kind, id: item.id, title: item.title });
  }, []);

  const modal = (
    <>
      <ContentDetailDrawer onClose={() => setDetail(null)} target={detail} />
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
    </>
  );
  return { open, modal };
}
