"use client";

import { useCallback, useState } from "react";
import { DocumentPreviewModal } from "@codementor/ui";
import { formatBytes } from "@codementor/utils";
import { api } from "@/lib/api";

/**
 * Xem tài liệu của nhóm học từ khung chat (chip đính kèm, trích nguồn của Tutor).
 * Cùng đường `?preview=1` với tab Tài liệu, nên quyền xem y như ở đó.
 */
export function useWorkspaceDocumentPreview(slug: string) {
  const [doc, setDoc] = useState<{ id: string; title: string } | null>(null);
  const open = useCallback((next: { id: string; title: string }) => setDoc(next), []);

  const modal = (
    <DocumentPreviewModal
      open={doc !== null}
      title={doc?.title ?? "Tài liệu"}
      onClose={() => setDoc(null)}
      load={async () => {
        const [meta, signed] = await Promise.all([
          api.workspaces.document(slug, doc!.id),
          api.workspaces.documentDownload(slug, doc!.id, true),
        ]);
        const size = Number(meta.sizeBytes ?? 0);
        return {
          url: signed.url,
          docType: meta.docType,
          meta: [meta.docType.toUpperCase(), size ? formatBytes(size) : ""].filter(Boolean).join(" · "),
        };
      }}
    />
  );
  return { open, modal };
}
