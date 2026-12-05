import { SealPercentIcon as BadgePercent } from "@phosphor-icons/react/ssr";
import { PageHeader } from "@codementor/ui";
import { PromotionManager } from "@/features/commerce/promotion-manager";

export default function Page() {
  return (
    <div className="space-y-5">
      <PageHeader
        icon={BadgePercent}
        title="Quản lý khuyến mãi"
        description="Quản lý các chương trình ưu đãi trên toàn hệ thống. Đề xuất của giảng viên nằm ở Hàng chờ duyệt."
      />
      <PromotionManager />
    </div>
  );
}
