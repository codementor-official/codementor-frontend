import type { RevisionChange } from "./revision-changes";

/** Bảng "trước → sau" của bản sửa chờ duyệt. Không có thay đổi nào thì không vẽ gì. */
export function RevisionChangesTable({ changes }: { changes: RevisionChange[] }) {
  if (changes.length === 0) return null;
  return (
    <table className="w-full text-left text-xs">
      <thead className="text-muted-foreground">
        <tr>
          <th className="py-1 pr-3 font-medium">Mục</th>
          <th className="py-1 pr-3 font-medium">Bản đang công khai</th>
          <th className="py-1 font-medium">Bản sửa</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {changes.map((change) => (
          <tr key={change.label}>
            <td className="py-1.5 pr-3 font-medium whitespace-nowrap">{change.label}</td>
            <td className="py-1.5 pr-3 break-words text-muted-foreground">{change.before}</td>
            <td className="py-1.5 break-words">{change.after}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
