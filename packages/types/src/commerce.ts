export interface CommercePage<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}
export interface CourseOffer {
  priceVnd: number;
  listPriceVnd: number;
  pendingPriceVnd: number | null;
  /** Chỉ có khi người xem quản lý được khoá học. */
  promotionRequest?: CoursePromotionRequest | null;
  salePriceVnd: number | null;
  savingsVnd: number;
  discountPercent: number;
  promotion: CoursePromotion | null;
  pricingType: "free" | "paid";
  owned: boolean;
  currency: "VND";
}
export interface CoursePromotion {
  label: string;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
}
export type PromotionPriceMode = "keep_percent" | "keep_price" | "custom" | "remove";
export interface PriceReviewSide {
  listPriceVnd: number;
  promotion: { salePriceVnd: number; label: string; startsAt: string; endsAt: string; isActive: boolean } | null;
}
/** Một đề xuất giá/ưu đãi đang chờ: cấu hình đang công khai và cấu hình sau khi duyệt. */
export interface PriceReview {
  courseId: string;
  title: string;
  courseStatus: string;
  updatedAt: string;
  current: PriceReviewSide;
  proposed: PriceReviewSide;
}
export interface CoursePromotionRequest {
  requiresPriceApproval?: boolean;
  basePriceVnd?: number | null;
  id: string;
  action: "upsert" | "remove";
  salePriceVnd: number | null;
  label: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean | null;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reviewReason: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}
export interface CoursePromotionProduct {
  pendingPriceVnd?: number | null;
  courseId: string;
  title: string;
  coverImageUrl: string | null;
  status: string;
  authorName: string | null;
  priceVnd: number;
  listPriceVnd: number;
  salePriceVnd: number | null;
  savingsVnd: number;
  discountPercent: number;
  promotion: CoursePromotion | null;
  promotionRequest: CoursePromotionRequest | null;
}
export type PaymentMethod = "mock" | "vnpay" | "momo";
export interface CommerceConfig {
  methods: PaymentMethod[];
  mode: "mock" | "sandbox";
  label: string;
}
export interface CommerceOrder {
  pricingSnapshot?: {
    originalPriceVnd: number;
    discountVnd: number;
    finalAmountVnd: number;
    priceVersion: number;
    promotion: {
      label: string;
      salePriceVnd: number;
      startsAt: string;
      endsAt: string;
      version: string;
    } | null;
  } | null;
  id: string;
  buyer: { name: string; email: string } | null;
  courseId: string;
  courseTitle: string;
  courseCoverImageUrl: string | null;
  amount: number;
  currency: string;
  instructorAmount: number;
  platformAmount: number;
  instructorBps: number;
  status: string;
  incomeState: string;
  mode: string;
  createdAt: string;
  expiresAt: string;
  availableAt: string | null;
  holdMinutes?: number;
  paymentVerified?: boolean;
  nextVerificationAt?: string | null;
  refundBlocked?: boolean;
  holdExpired?: boolean | null;
  settledAt: string | null;
  feeAmount: number | null;
  feeSource: string;
}
export interface CoursePurchasePage extends CommercePage<CommerceOrder> {
  summary: { paidCount: number; grossAmount: number; instructorAmount: number };
}
export interface PurchaseDetail extends CommerceOrder {
  payment: {
    id: string;
    provider: PaymentMethod;
    status: string;
    checkoutUrl: string | null;
  };
  refund: { id: string; status: string; reason: string } | null;
}
export interface CommercePolicy {
  instructorBps: number;
  holdDays: number;
  holdMinutes?: number;
  minimumWithdrawal: number;
  approvalRequired: boolean;
}
export interface CommerceJobStage {
  name: "payments" | "refunds" | "expiry" | "income" | "payouts";
  selected: number;
  completed: number;
  waiting: number;
  failed: number;
  error?: string;
  items: {
    id: string;
    outcome: "completed" | "waiting" | "failed";
    status?: string;
  }[];
}
export interface CommerceJobRun {
  runId: string;
  startedAt: string;
  finishedAt: string;
  status: "completed" | "partial" | "already_running";
  processed: boolean;
  stages: CommerceJobStage[];
  releasedAmountVnd: number;
  debtOffsetVnd: number;
  remaining: {
    holding: number;
    refundBlocked: number;
    unverified: number;
    eligible: number;
  } | null;
  orderReport?: CommerceJobOrderReport | null;
}
export interface CommerceJobOrder {
  id: string;
  courseTitle: string;
  instructorName: string;
  buyerName: string;
  amountVnd: number;
  instructorAmountVnd: number;
  releasedAmountVnd: number;
  debtOffsetVnd: number;
  status: string;
  incomeState: string;
  reason:
    | "released"
    | "available"
    | "refund"
    | "verification"
    | "holding"
    | "eligible"
    | "review"
    | "not_paid";
  holdUntil: string | null;
  verifiedAt: string | null;
  nextVerificationAt: string | null;
  verificationDeferred: boolean;
  encounteredError: boolean;
}
export interface CommerceJobOrderReport {
  items: CommerceJobOrder[];
  total: number;
  page: number;
  limit: number;
  capturedAt: string;
}
export type PayoutMethod = "bank" | "momo" | "vnpay";
export interface PayoutRecipient {
  method: PayoutMethod;
  institutionCode: string;
  accountName: string;
  accountNumber: string;
  label: string;
  testReference: string;
}
export interface WalletSummary {
  balances: Record<string, number>;
  recipient: PayoutRecipient | null;
  policy: CommercePolicy;
  mode: string;
  holding?: {
    nextDeadlineAt: string | null;
    nextVerificationAt?: string | null;
    awaitingRelease: number;
    unverified: number;
    refundBlocked: number;
  };
}
export interface CommerceWithdrawal {
  id: string;
  amount: number;
  status: string;
  scenario: string;
  recipient: PayoutRecipient;
  createdAt: string;
  reason: string | null;
}
export interface CommerceLedgerEntry {
  id: string;
  account: string;
  amount: number;
  event: string;
  createdAt: string;
  orderId: string | null;
  withdrawalId: string | null;
}
export interface CommerceAudit {
  id: string;
  action: string;
  entityId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}
export const COMMERCE_STATUS: Record<string, string> = {
  pending: "Đang chờ",
  paid: "Đã thanh toán",
  failed: "Thất bại",
  cancelled: "Đã hủy",
  expired: "Hết hạn",
  review: "Cần kiểm tra",
  refunded: "Đã hoàn tiền",
  none: "Chưa phát sinh",
  available: "Có thể rút",
  refund_held: "Giữ để hoàn tiền",
  requested: "Chờ duyệt",
  approved: "Đã duyệt",
  processing: "Đang xử lý",
  unknown: "Chưa rõ kết quả",
  succeeded: "Thành công",
  rejected: "Đã từ chối",
  reserved: "Đang giữ để rút",
  debt: "Cần thu hồi",
  clearing: "Tài khoản đối ứng",
  platform: "Phần CodeMentor",
  fees: "Phí cổng thanh toán",
};

/** Proceeds can be on hold even after the related payment is complete. */
export const COMMERCE_INCOME_STATUS: Record<string, string> = {
  none: "Chưa ghi nhận doanh thu",
  pending: "Chờ doanh thu khả dụng",
  available: "Có thể rút",
  refund_held: "Tạm giữ để xử lý hoàn tiền",
  refunded: "Đã hoàn tiền",
  debt: "Cần thu hồi",
};
