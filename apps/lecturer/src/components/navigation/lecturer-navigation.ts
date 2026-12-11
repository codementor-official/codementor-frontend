import {
  Article,
  Certificate,
  Course,
  Dashboard,
  Document,
  Lecter,
  Offer,
  Practice,
  Profile,
  Roadmap,
  Wallet,
} from "@codementor/ui/icons";
import type { AppNavItem } from "@codementor/ui";

export interface LecturerNavItem {
  href: string;
  icon: AppNavItem["icon"];
  label: string;
}

export interface LecturerNavGroup {
  label: string;
  items: LecturerNavItem[];
}

/**
 * Two groups, deliberately. The admin console needs six because it governs the whole
 * platform; a lecturer does two things — prepare teaching material and manage their
 * own account — and a sidebar that implies more than that is a sidebar people stop
 * reading.
 */
export const lecturerNavigation: LecturerNavGroup[] = [
  {
    label: "Giảng dạy",
    items: [
      { href: "/dashboard", icon: Dashboard, label: "Bảng điều khiển" },
      // Trên danh sách nội dung, không dưới: Lecter là chỗ bắt đầu soạn một bài mới, còn
      // ba mục kia là chỗ quản lý bài đã có.
      { href: "/lecter", icon: Lecter, label: "Lecter" },
      // Thứ tự đi từ ngoài vào trong: lộ trình chứa khóa học, khóa học chứa bài.
      // Không có mục "Bài học" — `lessons` bắt buộc thuộc một chương nên không tồn tại
      // ngoài khóa học; nó được soạn trong studio khóa học, không phải một màn riêng.
      { href: "/roadmaps", icon: Roadmap, label: "Lộ trình" },
      { href: "/courses", icon: Course, label: "Khóa học" },
      { href: "/certificates", icon: Certificate, label: "Chứng chỉ" },
      { href: "/promotions", icon: Offer, label: "Khuyến mãi" },
      { href: "/exercises", icon: Practice, label: "Bài code" },
      { href: "/articles", icon: Article, label: "Bài viết" },
      // Cuối nhóm, sau bốn mục trên: chúng là nội dung phát hành cho người học, còn Tài liệu
      // là nguyên liệu đầu vào của Lecter và không bao giờ ra tới trang người học.
      { href: "/documents", icon: Document, label: "Tài liệu" },
    ],
  },
  {
    label: "Tài khoản",
    items: [
      { href: "/profile", icon: Profile, label: "Hồ sơ" },
      { href: "/earnings", icon: Wallet, label: "Doanh thu" },
    ],
  },
];
