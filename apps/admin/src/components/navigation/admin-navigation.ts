import {
  Article,
  Certificate,
  Course,
  Dashboard,
  Data,
  Flag,
  Group,
  Journal,
  Judge,
  Moderate,
  Offer,
  Plan,
  Practice,
  Profile,
  Pulse,
  Report,
  Revenue,
  Roadmap,
  Settings,
  Wallet,
} from "@codementor/ui/icons";
import type { AppNavItem } from "@codementor/ui";

export interface AdminNavItem {
  href: string;
  icon: AppNavItem["icon"];
  label: string;
}

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

/**
 * Đường dẫn giữ nguyên tiếng Anh, chỉ nhãn hiển thị là tiếng Việt: URL là một phần giao
 * kèo với trình duyệt (dấu trang, lịch sử, liên kết đã gửi đi), còn nhãn thì không.
 */
export const adminNavigation: AdminNavGroup[] = [
  {
    label: "Tổng quan",
    items: [{ href: "/dashboard", icon: Dashboard, label: "Bảng điều khiển" }],
  },
  {
    label: "Kiểm duyệt",
    items: [{ href: "/moderation", icon: Moderate, label: "Hàng chờ duyệt" }],
  },
  {
    label: "Quản lý",
    items: [
      { href: "/users", icon: Profile, label: "Người dùng" },
      { href: "/courses", icon: Course, label: "Khoá học" },
      { href: "/learning-paths", icon: Roadmap, label: "Lộ trình học" },
      { href: "/certificates", icon: Certificate, label: "Chứng chỉ" },
      { href: "/learning-reports", icon: Report, label: "Báo cáo học tập" },
      { href: "/workspaces", icon: Group, label: "Nhóm học tập" },
      { href: "/commerce", icon: Wallet, label: "Giao dịch" },
      { href: "/revenue", icon: Revenue, label: "Doanh thu hệ thống" },
      { href: "/promotions", icon: Offer, label: "Khuyến mãi" },
      { href: "/workspace-plans", icon: Plan, label: "Gói nhóm" },
    ],
  },
  {
    label: "Nội dung",
    items: [
      { href: "/posts", icon: Article, label: "Bài viết" },
      { href: "/exercises", icon: Practice, label: "Bài tập" },
    ],
  },
  {
    label: "Nền tảng",
    items: [
      { href: "/ai-operations", icon: Data, label: "Vận hành AI" },
      { href: "/code-judge", icon: Judge, label: "Chấm bài" },
      { href: "/system-activity", icon: Pulse, label: "Hoạt động hệ thống" },
    ],
  },
  {
    label: "Giám sát",
    items: [
      { href: "/reports", icon: Flag, label: "Báo cáo vi phạm" },
      { href: "/audit-logs", icon: Journal, label: "Nhật ký kiểm toán" },
    ],
  },
  {
    label: "Hệ thống",
    items: [{ href: "/settings", icon: Settings, label: "Cài đặt" }],
  },
];
