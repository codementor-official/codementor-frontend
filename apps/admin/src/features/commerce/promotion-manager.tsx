"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { apiErrorMessage } from "@codementor/api-client";
import { CONTENT_STATUS_LABELS, type CoursePromotionProduct } from "@codementor/types";
import { Button, Card, CourseCover, CoursePrice, Field, fieldA11y, Modal, ServerPagination, useFieldErrors, useToast, useUrlState } from "@codementor/ui";
import { promotion as promotionRule, toNumber } from "@codementor/utils";
import { StackSimpleIcon as Layers3, MagnifyingGlassIcon as Search } from "@phosphor-icons/react/ssr";
import { Offer } from "@codementor/ui/icons";
import { useAdminApi } from "@/features/auth/admin-api";
import { commerceAdminApi as api } from "./api";
import { inputClassName } from "./form-style";

function localDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

// Không kẹp lên mức tối thiểu: backend từ chối giá dưới 5.000 ₫ chứ không tự nâng, nên xem
// trước phải hiện đúng con số sẽ bị từ chối.
function discountedPrice(listPrice: number, percent: number) {
  return Math.floor(listPrice * (100 - percent) / 100_000) * 1_000;
}

type PromotionState = "none" | "pending" | "rejected" | "active" | "scheduled" | "ended" | "paused";

function promotionState(item: CoursePromotionProduct): PromotionState {
  if (item.promotionRequest?.status === "pending") return "pending";
  if (item.promotionRequest?.status === "rejected" && !item.promotion) return "rejected";
  if (!item.promotion) return "none";
  if (!item.promotion.isActive) return "paused";
  const now = Date.now();
  if (item.promotion.startsAt && new Date(item.promotion.startsAt).getTime() > now) return "scheduled";
  if (item.promotion.endsAt && new Date(item.promotion.endsAt).getTime() < now) return "ended";
  return "active";
}

/** Mặc định chỉ hiện những khoá thật sự có ưu đãi để quản lý. */
const CURRENT_STATES: PromotionState[] = ["pending", "active", "scheduled", "paused"];

const promotionStateLabel: Record<PromotionState, string> = {
  none: "Chưa có ưu đãi",
  pending: "Chờ Admin duyệt",
  rejected: "Đã từ chối",
  active: "Đang áp dụng",
  scheduled: "Sắp diễn ra",
  ended: "Đã kết thúc",
  paused: "Đang tạm dừng",
};

export function PromotionManager() {
  const request = useAdminApi();
  const toast = useToast();
  const [items, setItems] = useState<CoursePromotionProduct[]>([]);
  const [selected, setSelected] = useState<CoursePromotionProduct | null>(null);
  const [query, setQuery] = useUrlState("q", "");
  const [priceFilter, setPriceFilter] = useUrlState("price", "all");
  const [promotionFilter, setPromotionFilter] = useUrlState("promotion", "current");
  const [sort, setSort] = useUrlState("sort", "title");
  const [page, setPage] = useUrlState("promoPage", 1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [label, setLabel] = useState("Ưu đãi khóa học");
  const [salePrice, setSalePrice] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [active, setActive] = useState(true);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkCourseIds, setBulkCourseIds] = useState<string[]>([]);
  const [bulkQuery, setBulkQuery] = useState("");
  // Chuỗi, không phải số: ô trống không được tự thành 0 (xem `integer` ở @codementor/utils).
  const [bulkDiscount, setBulkDiscount] = useState("20");
  const listPrice = selected ? (selected.pendingPriceVnd ?? selected.listPriceVnd) : undefined;
  const single = useFieldErrors({ label, salePrice, startsAt, endsAt }, promotionRule({ label, startsAt, endsAt, salePrice, listPrice }));
  const bulk = useFieldErrors({ label, discount: bulkDiscount, startsAt, endsAt }, promotionRule({ label, startsAt, endsAt, discount: bulkDiscount }));
  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems((await api.promotions(request)) ?? []);
      setError("");
    } catch (exception) {
      setError(apiErrorMessage(exception));
    } finally { setLoading(false); }
  }, [request]);
  useEffect(() => { void load(); }, [load]);
  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase("vi");
    return items
      .filter((item) => !needle || `${item.title} ${item.authorName ?? ""}`.toLocaleLowerCase("vi").includes(needle))
      .filter((item) => {
        if (priceFilter === "free") return item.listPriceVnd === 0;
        if (priceFilter === "under_100") return item.listPriceVnd > 0 && item.listPriceVnd < 100_000;
        if (priceFilter === "100_200") return item.listPriceVnd >= 100_000 && item.listPriceVnd <= 200_000;
        if (priceFilter === "over_200") return item.listPriceVnd > 200_000;
        return true;
      })
      .filter((item) => promotionFilter === "all" || (promotionFilter === "current" ? CURRENT_STATES.includes(promotionState(item)) : promotionState(item) === promotionFilter))
      .sort((a, b) => {
        if (sort === "price_low") return a.listPriceVnd - b.listPriceVnd;
        if (sort === "price_high") return b.listPriceVnd - a.listPriceVnd;
        if (sort === "discount") return b.discountPercent - a.discountPercent;
        return a.title.localeCompare(b.title, "vi");
      });
  }, [items, priceFilter, promotionFilter, query, sort]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(visible.length / 20)));
  const pagedItems = visible.slice((currentPage - 1) * 20, currentPage * 20);
  const counts = useMemo(() => ({
    paid: items.filter((item) => item.listPriceVnd > 0).length,
    active: items.filter((item) => promotionState(item) === "active").length,
    scheduled: items.filter((item) => promotionState(item) === "scheduled").length,
    inactive: items.filter((item) => ["ended", "paused"].includes(promotionState(item))).length,
    pending: items.filter((item) => promotionState(item) === "pending").length,
  }), [items]);
  const bulkCandidates = useMemo(() => {
    const needle = bulkQuery.trim().toLocaleLowerCase("vi");
    return items.filter((item) => item.listPriceVnd > 1_000 && item.pendingPriceVnd == null)
      .filter((item) => item.promotionRequest?.status !== "pending")
      .filter((item) => !needle || `${item.title} ${item.authorName ?? ""}`.toLocaleLowerCase("vi").includes(needle));
  }, [bulkQuery, items]);
  function edit(item: CoursePromotionProduct) {
    const now = new Date();
    const twoWeeksLater = new Date(now);
    twoWeeksLater.setDate(twoWeeksLater.getDate() + 14);
    setSelected(item);
    setBulkOpen(false);
    setLabel(item.promotion?.label ?? "Ưu đãi khóa học");
    setSalePrice(item.salePriceVnd ? String(item.salePriceVnd) : "");
    setStartsAt(localDate(item.promotion?.startsAt) || localDate(now.toISOString()));
    setEndsAt(localDate(item.promotion?.endsAt) || localDate(twoWeeksLater.toISOString()));
    setActive(item.promotion?.isActive ?? true);
    single.reset();
  }
  async function save() {
    if (!selected) return;
    setBusy(true);
    try {
      await api.promotion(request, selected.courseId, { salePriceVnd: toNumber(salePrice), label: label.trim(), startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString(), isActive: active });
      toast.success(selected.pendingPriceVnd != null ? "Đã lưu đề xuất cùng giá mới. Duyệt tại Hàng chờ duyệt." : "Đã cập nhật khuyến mãi cho khóa học.");
      setSelected(null);
      await load();
    } catch (exception) { toast.error(apiErrorMessage(exception)); }
    finally { setBusy(false); }
  }
  async function remove() {
    if (!selected) return;
    setBusy(true);
    try {
      await api.removePromotion(request, selected.courseId);
      toast.success(selected.pendingPriceVnd != null ? "Đã gửi yêu cầu gỡ cùng giá mới; cấu hình công khai chưa thay đổi." : "Đã gỡ khuyến mãi.");
      setSelected(null);
      await load();
    } catch (exception) { toast.error(apiErrorMessage(exception)); }
    finally { setBusy(false); }
  }
  function createPromotion() {
    const candidates = items.filter((item) => item.listPriceVnd > 1_000 && item.pendingPriceVnd == null && item.promotionRequest?.status !== "pending");
    if (!candidates.length) {
      toast.info("Không có khóa học phù hợp. Khóa miễn phí hoặc đang chờ duyệt không thể thêm vào chương trình theo lô.");
      return;
    }
    const now = new Date();
    const twoWeeksLater = new Date(now);
    twoWeeksLater.setDate(twoWeeksLater.getDate() + 14);
    setSelected(null);
    setBulkCourseIds([]);
    setBulkQuery("");
    setBulkDiscount("20");
    setLabel("Ưu đãi khóa học");
    setStartsAt(localDate(now.toISOString()));
    setEndsAt(localDate(twoWeeksLater.toISOString()));
    setActive(true);
    setBulkOpen(true);
    bulk.reset();
  }
  function toggleBulkCourse(courseId: string) {
    setBulkCourseIds((current) => current.includes(courseId)
      ? current.filter((id) => id !== courseId)
      : [...current, courseId]);
  }
  async function saveBatch() {
    if (!bulkCourseIds.length) return;
    setBusy(true);
    try {
      const result = await api.batchPromotion(request, {
        courseIds: bulkCourseIds,
        discountPercent: toNumber(bulkDiscount),
        label: label.trim(),
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        isActive: active,
      });
      toast.success(`Đã áp dụng chương trình cho ${result?.updated ?? bulkCourseIds.length} khóa học.`);
      setBulkOpen(false);
      setBulkCourseIds([]);
      await load();
    } catch (exception) { toast.error(apiErrorMessage(exception)); }
    finally { setBusy(false); }
  }
  function applyDiscount(percent: number) {
    if (!selected) return;
    setSalePrice(String(Math.max(5_000, Math.floor((selected.pendingPriceVnd ?? selected.listPriceVnd) * (100 - percent) / 100_000) * 1_000)));
  }
  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 bg-primary/5 p-5">
          <div className="flex items-center gap-3"><span className="rounded-lg bg-muted p-2.5 text-foreground"><Offer className="size-5" /></span><div><p className="text-base font-semibold">Chương trình và đề xuất</p><p className="mt-0.5 text-sm text-muted-foreground">Tạo ưu đãi trực tiếp. Đề xuất của giảng viên được duyệt ở Hàng chờ duyệt. Để thêm ưu đãi riêng cho một khoá, chọn bộ lọc “Chưa có ưu đãi”.</p></div></div>
          <Button onClick={createPromotion}><Layers3 className="size-4" /> Tạo khuyến mãi cho nhiều khóa học</Button>
        </div>
        <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">{counts.paid} khóa học trả phí · {counts.pending} chờ duyệt · {counts.active} đang áp dụng · {counts.scheduled} sắp diễn ra · {counts.inactive} tạm dừng hoặc đã kết thúc</p>
      </Card>
      <Card className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-[minmax(240px,1fr)_190px_190px_180px]">
        <label className="relative"><Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" /><input aria-label="Tìm khóa học khuyến mãi" className="w-full rounded-lg border border-border bg-background py-2 pr-3 pl-9 text-sm" placeholder="Tìm khóa học hoặc giảng viên" value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} /></label>
        <select aria-label="Lọc khoảng giá" className={inputClassName} value={priceFilter} onChange={(event) => { setPage(1); setPriceFilter(event.target.value); }}><option value="all">Mọi mức giá</option><option value="free">Miễn phí</option><option value="under_100">Dưới 100.000 ₫</option><option value="100_200">100.000 ₫ – 200.000 ₫</option><option value="over_200">Trên 200.000 ₫</option></select>
        <select aria-label="Lọc trạng thái khuyến mãi" className={inputClassName} value={promotionFilter} onChange={(event) => { setPage(1); setPromotionFilter(event.target.value); }}><option value="current">Đang có ưu đãi</option><option value="all">Mọi khoá trả phí</option><option value="pending">Chờ Admin duyệt</option><option value="none">Chưa có ưu đãi</option><option value="active">Đang áp dụng</option><option value="scheduled">Sắp diễn ra</option><option value="paused">Đang tạm dừng</option><option value="ended">Đã kết thúc</option><option value="rejected">Đã từ chối</option></select>
        <select aria-label="Sắp xếp khóa học" className={inputClassName} value={sort} onChange={(event) => { setPage(1); setSort(event.target.value); }}><option value="title">Tên A–Z</option><option value="discount">Giảm nhiều nhất</option><option value="price_low">Giá thấp đến cao</option><option value="price_high">Giá cao đến thấp</option></select>
      </Card>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {loading ? <p className="p-8 text-center text-sm text-muted-foreground">Đang tải sản phẩm…</p> : !visible.length ? <Card className="p-10 text-center text-sm text-muted-foreground">{promotionFilter === "current" ? "Chưa có khóa học nào có ưu đãi đang chạy, sắp chạy, tạm dừng hoặc chờ duyệt." : "Không có khóa học phù hợp."}</Card> : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="border-b border-border bg-muted/60 text-xs text-muted-foreground">
                <tr><th className="px-4 py-3 font-medium">Khóa học</th><th className="px-4 py-3 font-medium">Giảng viên</th><th className="px-4 py-3 font-medium">Giá hiện tại</th><th className="px-4 py-3 font-medium">Chương trình</th><th className="px-4 py-3 font-medium whitespace-nowrap">Trạng thái</th><th className="px-4 py-3 text-right font-medium whitespace-nowrap">Thao tác</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedItems.map((item) => {
                  const state = promotionState(item);
                  return (
                    <tr key={item.courseId} className="align-middle hover:bg-muted/30">
                      <td className="px-4 py-3"><div className="flex min-w-64 items-center gap-3"><CourseCover src={item.coverImageUrl} title={item.title} className="h-14 w-24 shrink-0" /><div className="min-w-0"><p className="truncate font-semibold">{item.title}</p><p className="mt-1 text-xs text-muted-foreground">{CONTENT_STATUS_LABELS[item.status as keyof typeof CONTENT_STATUS_LABELS] ?? item.status}</p></div></div></td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{item.authorName ?? "Chưa có giảng viên"}</td>
                      <td className="px-4 py-3 whitespace-nowrap"><CoursePrice className="text-sm" priceVnd={item.priceVnd} listPriceVnd={item.listPriceVnd} /></td>
                      <td className="max-w-64 px-4 py-3"><p className="truncate font-medium">{item.promotionRequest?.status === "pending" ? item.promotionRequest.label : item.promotion?.label ?? "—"}</p>{item.promotion?.endsAt && <p className="mt-1 text-xs text-muted-foreground">Đến {new Date(item.promotion.endsAt).toLocaleString("vi-VN")}</p>}{item.promotionRequest?.status === "rejected" && item.promotionRequest.reviewReason && <p className="mt-1 line-clamp-1 text-xs text-destructive">{item.promotionRequest.reviewReason}</p>}</td>
                      <td className="px-4 py-3 whitespace-nowrap"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${state === "active" || state === "pending" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>{state === "pending" && item.status !== "published" ? "Duyệt cùng khóa học" : promotionStateLabel[state]}</span></td>
                      <td className="px-4 py-3 whitespace-nowrap"><div className="flex justify-end gap-2">{state === "pending" && ["published", "pending_review"].includes(item.status) && <Link className="inline-flex items-center rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90" href={`/moderation?q=${encodeURIComponent(item.title)}`}>Mở hàng chờ duyệt</Link>}{state === "pending" && item.promotion && <Button variant="outline" onClick={() => edit(item)}>Hiện tại</Button>}{state !== "pending" && <Button disabled={(item.pendingPriceVnd ?? item.listPriceVnd) === 0} variant={item.promotion ? "outline" : "default"} onClick={() => edit(item)}>{(item.pendingPriceVnd ?? item.listPriceVnd) === 0 ? "Miễn phí" : item.promotion ? "Quản lý" : "Thêm ưu đãi"}</Button>}</div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        <ServerPagination page={currentPage} total={visible.length} pageSize={20} disabled={loading || busy} onPageChange={setPage} /></Card>
      )}
      <Modal open={Boolean(selected)} onClose={() => !busy && setSelected(null)} title={selected?.promotion ? "Quản lý khuyến mãi" : "Thêm khóa học vào khuyến mãi"} description={selected?.title} footer={<><Button variant="outline" disabled={busy} onClick={() => setSelected(null)}>Hủy</Button>{selected?.promotion && <Button variant="outline" disabled={busy} onClick={() => void remove()}>Gỡ khuyến mãi</Button>}<Button disabled={busy || !selected} onClick={() => { if (single.validate()) void save(); }}>{busy ? "Đang lưu…" : selected?.promotion ? "Lưu thay đổi" : "Áp dụng khuyến mãi"}</Button></>}>
        {selected && <div className="space-y-5"><div className="flex items-center gap-3 rounded-xl border border-border bg-muted/50 p-3"><CourseCover src={selected.coverImageUrl} title={selected.title} className="h-16 w-24" /><div><p className="text-xs text-muted-foreground">Giá niêm yết</p><CoursePrice priceVnd={selected.pendingPriceVnd ?? selected.listPriceVnd} /><p className="mt-1 text-xs text-muted-foreground">Giá ưu đãi chỉ thay đổi giá bán trong thời gian đã chọn.</p></div></div><div className="grid gap-3 sm:grid-cols-2"><Field wide error={single.errors.label} htmlFor="promo-label" label="Tên chương trình" description="Từ 2 đến 60 ký tự."><input {...fieldA11y("promo-label", single.errors.label)} className={inputClassName} value={label} onChange={(event) => setLabel(event.target.value)} /></Field><Field wide error={single.errors.salePrice} htmlFor="promo-price" label="Giá ưu đãi (VND)" description="Từ 5.000 ₫ và thấp hơn giá niêm yết."><input {...fieldA11y("promo-price", single.errors.salePrice)} className={inputClassName} inputMode="numeric" value={salePrice} onChange={(event) => setSalePrice(event.target.value)} /></Field><div className="flex flex-wrap gap-2 sm:col-span-2"><span className="self-center text-xs text-muted-foreground">Giảm nhanh:</span>{[10, 20, 25, 30, 50].map((percent) => <button key={percent} type="button" onClick={() => applyDiscount(percent)} className="rounded-full border border-border px-2.5 py-1 text-xs font-semibold hover:border-primary hover:text-primary">-{percent}%</button>)}</div><Field error={single.errors.startsAt} htmlFor="promo-starts" label="Bắt đầu"><input {...fieldA11y("promo-starts", single.errors.startsAt)} className={inputClassName} type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></Field><Field error={single.errors.endsAt} htmlFor="promo-ends" label="Kết thúc"><input {...fieldA11y("promo-ends", single.errors.endsAt)} className={inputClassName} type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></Field></div><label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm"><input className="mt-0.5" type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /><span><strong className="block">Cho phép áp dụng khuyến mãi</strong><span className="mt-0.5 block text-xs text-muted-foreground">Tắt lựa chọn này để tạm dừng ưu đãi nhưng vẫn giữ cấu hình.</span></span></label><div className="rounded-lg bg-primary/5 p-3 text-sm"><p className="font-medium">Xem trước giá hiển thị</p><CoursePrice className="mt-1" priceVnd={single.errors.salePrice || !salePrice.trim() ? (selected.pendingPriceVnd ?? selected.listPriceVnd) : toNumber(salePrice)} listPriceVnd={selected.pendingPriceVnd ?? selected.listPriceVnd} /></div></div>}
      </Modal>
      <Modal open={bulkOpen} onClose={() => !busy && setBulkOpen(false)} width="lg" title="Tạo chương trình khuyến mãi" description="Chọn nhiều khóa học và áp dụng cùng mức giảm, tên chương trình và thời gian." footer={<><Button variant="outline" disabled={busy} onClick={() => setBulkOpen(false)}>Hủy</Button><Button disabled={busy || !bulkCourseIds.length} onClick={() => { if (bulk.validate()) void saveBatch(); }}>{busy ? "Đang áp dụng…" : `Áp dụng cho ${bulkCourseIds.length} khóa học`}</Button></>}>
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2"><Field wide error={bulk.errors.label} htmlFor="bulk-label" label="Tên chương trình" description="Từ 2 đến 60 ký tự."><input {...fieldA11y("bulk-label", bulk.errors.label)} className={inputClassName} value={label} onChange={(event) => setLabel(event.target.value)} /></Field><Field error={bulk.errors.discount} htmlFor="bulk-discount" label="Mức giảm (%)" description="Số nguyên từ 1 đến 99."><input {...fieldA11y("bulk-discount", bulk.errors.discount)} className={inputClassName} inputMode="numeric" value={bulkDiscount} onChange={(event) => setBulkDiscount(event.target.value)} /></Field><div className="flex flex-wrap items-end gap-2">{[10, 20, 25, 30, 50].map((percent) => <button key={percent} type="button" onClick={() => setBulkDiscount(String(percent))} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${bulkDiscount === String(percent) ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary hover:text-primary"}`}>-{percent}%</button>)}</div><Field error={bulk.errors.startsAt} htmlFor="bulk-starts" label="Bắt đầu"><input {...fieldA11y("bulk-starts", bulk.errors.startsAt)} className={inputClassName} type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></Field><Field error={bulk.errors.endsAt} htmlFor="bulk-ends" label="Kết thúc"><input {...fieldA11y("bulk-ends", bulk.errors.endsAt)} className={inputClassName} type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></Field></div>
          <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm"><input className="mt-0.5" type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /><span><strong className="block">Bật chương trình theo lịch</strong><span className="mt-0.5 block text-xs text-muted-foreground">Có thể lưu ở trạng thái tạm dừng và bật lại sau.</span></span></label>
          <div className="rounded-xl border border-border"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-3"><label className="relative min-w-56 flex-1"><Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" /><input aria-label="Tìm khóa học để thêm" className="w-full rounded-lg border border-border bg-background py-2 pr-3 pl-9 text-sm" placeholder="Tìm khóa học hoặc giảng viên" value={bulkQuery} onChange={(event) => setBulkQuery(event.target.value)} /></label><Button type="button" variant="outline" onClick={() => setBulkCourseIds((current) => bulkCandidates.every((item) => current.includes(item.courseId)) ? current.filter((id) => !bulkCandidates.some((item) => item.courseId === id)) : [...new Set([...current, ...bulkCandidates.map((item) => item.courseId)])])}>{bulkCandidates.length > 0 && bulkCandidates.every((item) => bulkCourseIds.includes(item.courseId)) ? "Bỏ chọn danh sách" : "Chọn tất cả kết quả"}</Button></div><div className="max-h-72 divide-y divide-border overflow-y-auto">{bulkCandidates.map((item) => { const checked = bulkCourseIds.includes(item.courseId); const preview = discountedPrice(item.listPriceVnd, bulk.errors.discount ? 0 : toNumber(bulkDiscount) || 0); return <label key={item.courseId} className={`flex cursor-pointer items-center gap-3 p-3 transition-colors ${checked ? "bg-primary/5" : "hover:bg-muted/50"}`}><input type="checkbox" checked={checked} onChange={() => toggleBulkCourse(item.courseId)} /><CourseCover src={item.coverImageUrl} title={item.title} className="h-12 w-20" /><span className="min-w-0 flex-1"><strong className="block truncate text-sm">{item.title}</strong><span className="block truncate text-xs text-muted-foreground">{item.authorName ?? "Chưa có giảng viên"}{item.promotion ? " · ưu đãi hiện tại sẽ được thay thế" : ""}</span></span><span className="grid shrink-0 grid-cols-2 gap-4 text-right"><span><span className="block text-2xs text-muted-foreground">Hiện tại</span><CoursePrice className="text-sm" priceVnd={item.priceVnd} listPriceVnd={item.listPriceVnd} /></span><span><span className="block text-2xs text-muted-foreground">Sau áp dụng</span><CoursePrice className="text-sm" priceVnd={preview} listPriceVnd={item.listPriceVnd} /></span></span></label>; })}{!bulkCandidates.length && <p className="p-8 text-center text-sm text-muted-foreground">Không có khóa học phù hợp.</p>}</div></div>
          <div className="flex items-center justify-between rounded-lg bg-primary/5 p-3 text-sm"><span><strong>{bulkCourseIds.length}</strong> khóa học đã chọn</span><span className="text-xs text-muted-foreground">Khóa đang chờ duyệt không được đưa vào thao tác theo lô.</span></div>
        </div>
      </Modal>
    </div>
  );
}
