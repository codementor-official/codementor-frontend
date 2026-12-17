"use client";
import { apiErrorMessage } from "@codementor/api-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button, Card, CoursePrice, Field, fieldA11y, useFieldErrors, useToast } from "@codementor/ui";
import { coursePrice, integer, MIN_PAID_PRICE_VND, promotion as promotionRule, scaledSalePrice, toNumber } from "@codementor/utils";
import type { CourseOffer, CoursePromotionRequest, PromotionPriceMode } from "@codementor/types";
import { inputClassName } from "@/components/form/field";
import { earningsApi, vnd } from "./api";
import { PendingPrice } from "./pending-price";
import { PriceChangeChoice, type CarriedPromotion } from "./price-change-choice";
/** Ưu đãi mà một lần đổi giá sẽ đụng tới — cùng luật với `setPrice` ở learning-service. */
function carriedPromotion(offer: CourseOffer | null, request: CoursePromotionRequest | null, now: number): CarriedPromotion | null {
  if (!offer) return null;
  if (request?.status === "pending") {
    return request.action === "upsert" && request.salePriceVnd
      ? { label: request.label ?? "Khuyến mãi", salePriceVnd: request.salePriceVnd, basePriceVnd: request.basePriceVnd || offer.listPriceVnd }
      : null;
  }
  const promotion = offer.promotion;
  return promotion && offer.salePriceVnd && promotion.endsAt && new Date(promotion.endsAt).getTime() > now
    ? { label: promotion.label, salePriceVnd: offer.salePriceVnd, basePriceVnd: offer.listPriceVnd }
    : null;
}
type PromoValues = { label: string; salePrice: string; startsAt: string; endsAt: string; active: boolean };
const promoKey = (v: PromoValues) => JSON.stringify(v);
/**
 * `onSaved`: giá/khuyến mãi vừa ghi — studio nạp lại phiên bản khoá học (giá đổi `updated_at` của khoá).
 * `withCourse`: khoá chưa công khai, hoặc đang chờ duyệt — khuyến mãi được duyệt cùng khoá, không vào hàng chờ riêng.
 * `saveRef`: nút "Lưu" chung ở đầu studio gọi hàm này để ghi luôn giá + khuyến mãi đang sửa dở.
 * Hàm ném lỗi (thay vì tự hiện) để nút chung báo lỗi bằng toast của nó.
 */
export function PriceEditor({ id, locked = false, withCourse = false, onSaved, saveRef }: {
  id: string;
  locked?: boolean;
  withCourse?: boolean;
  onSaved?: () => unknown;
  saveRef?: { current: (() => Promise<void>) | null };
}) {
  const [price, setPrice] = useState("0");
  const [saved, setSaved] = useState<number | null>(null);
  const [offer, setOffer] = useState<CourseOffer | null>(null);
  const [promotionRequest, setPromotionRequest] = useState<CoursePromotionRequest | null>(null);
  const [label, setLabel] = useState("Ưu đãi khóa học");
  const [salePrice, setSalePrice] = useState("");
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");
  const [active, setActive] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toast = useToast();
  const [mode, setMode] = useState<PromotionPriceMode>("keep_percent");
  const [carriedSale, setCarriedSale] = useState("");
  const [now] = useState(() => Date.now());
  const nextPrice = coursePrice(price) ? null : toNumber(price);
  const carried = carriedPromotion(offer, promotionRequest, now);
  // Chỉ hỏi khi giá mới thật sự tách khỏi giá mà ưu đãi đang tính trên đó. Giá 0 thì ưu đãi tự gỡ,
  // nhập lại giá đang bán thì là rút đề xuất.
  const asksChoice = carried !== null && nextPrice !== null && nextPrice > 0 && nextPrice !== saved
    && nextPrice !== carried.basePriceVnd && !(offer?.pendingPriceVnd != null && nextPrice === offer.listPriceVnd);
  const chosenSale = !asksChoice || mode === "remove" ? null
    : mode === "keep_percent" ? scaledSalePrice(carried.salePriceVnd, carried.basePriceVnd, nextPrice)
    : mode === "keep_price" ? carried.salePriceVnd : null;
  const choiceForm = useFieldErrors({ carriedSale, mode }, {
    carriedSale: !asksChoice ? undefined
      : mode === "custom"
        ? (integer(carriedSale, "Giá ưu đãi", { min: MIN_PAID_PRICE_VND, max: nextPrice - 1, optional: false }))
        : chosenSale !== null && (chosenSale < MIN_PAID_PRICE_VND || chosenSale >= nextPrice)
          ? "Lựa chọn này không hợp lệ với giá mới. Hãy chọn cách khác." : undefined,
    mode: undefined,
  });
  // Bản sao `PriceDto` + `listPriceViolation` (0 hoặc 5.000–999.999.999) và luật khuyến mãi dùng chung với Admin.
  const priceForm = useFieldErrors({ price }, { price: coursePrice(price) });
  const promoForm = useFieldErrors(
    { label, salePrice, startsAt, endsAt },
    promotionRule({ label, startsAt, endsAt, salePrice, listPrice: offer ? (offer.pendingPriceVnd ?? offer.listPriceVnd) : undefined }),
  );
  const { reset: resetPrice } = priceForm;
  const { reset: resetPromo } = promoForm;
  // Form khuyến mãi luôn phản ánh cấu hình mới nhất; giữ số cũ thì bấm "Cập nhật đề xuất" sẽ
  // ghi đè giá ưu đãi vừa chọn lúc đổi giá.
  // Bản khuyến mãi vừa nạp/vừa gửi — khác nó thì nút "Lưu" chung mới gửi khuyến mãi.
  const promoLoaded = useRef("");
  const fillPromotion = useCallback((o: CourseOffer, request: CoursePromotionRequest | null) => {
    const proposed = request?.status === "pending" || request?.status === "rejected" ? (request.action === "upsert" ? request : null) : null;
    const removing = request?.status === "pending" && request.action === "remove";
    const local = (value: string | null | undefined) => value ? new Date(new Date(value).getTime() - new Date(value).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "";
    const current = new Date();
    const values: PromoValues = {
      label: proposed?.label ?? o.promotion?.label ?? "Ưu đãi khóa học",
      salePrice: String((removing ? null : (proposed?.salePriceVnd ?? o.salePriceVnd)) ?? ""),
      startsAt: local(proposed?.startsAt ?? o.promotion?.startsAt) || local(current.toISOString()),
      endsAt: local(proposed?.endsAt ?? o.promotion?.endsAt) || local(new Date(current.getTime() + 14 * 86_400_000).toISOString()),
      active: proposed ? Boolean(proposed.isActive) : (o.promotion?.isActive ?? true),
    };
    setLabel(values.label);
    setSalePrice(values.salePrice);
    setStartsAt(values.startsAt);
    setEndsAt(values.endsAt);
    setActive(values.active);
    promoLoaded.current = promoKey(values);
    resetPromo();
  }, [resetPromo]);
  useEffect(() => {
    let active = true;
    void Promise.all([earningsApi.offer(id), earningsApi.promotions()])
      .then(([o, products]) => {
        if (active) {
          const request = products.find((item) => item.courseId === id)?.promotionRequest ?? null;
          setOffer(o);
          setPromotionRequest(request);
          const editablePrice = o.pendingPriceVnd ?? o.listPriceVnd;
          setSaved(editablePrice);
          setPrice(String(editablePrice));
          fillPromotion(o, request);
          // Giá trị vừa nạp là mốc "chưa sửa" — không tô đỏ thứ người dùng chưa đụng tới.
          resetPrice();
        }
      })
      .catch(() => {
        if (active) setError("Không tải được giá. Hãy tải lại trang.");
      });
    return () => {
      active = false;
    };
  }, [id, resetPrice, fillPromotion]);
  // Quay lại tab thì nạp giá mới nhất, nhưng KHÔNG đè lên giá đang gõ dở: focus cũng bắn khi bấm
  // lại vào cửa sổ, và người dùng mất số vừa nhập ngay trước khi bấm "Lưu giá".
  const editing = useRef(false);
  useEffect(() => {
    editing.current = saved !== null && price !== String(saved);
  }, [saved, price]);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      void earningsApi.offer(id).then((next) => {
        if (!active) return;
        setOffer(next);
        if (editing.current) return;
        setSaved(next.pendingPriceVnd ?? next.listPriceVnd);
        setPrice(String(next.pendingPriceVnd ?? next.listPriceVnd));
        resetPrice();
      }).catch(() => undefined);
    };
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.removeEventListener("focus", refresh);
    };
  }, [id, resetPrice]);
  async function writePrice() {
    const result = await earningsApi.price(id, toNumber(price), asksChoice
      ? { mode, ...(mode === "custom" ? { salePriceVnd: toNumber(carriedSale) } : {}) }
      : undefined);
    const next = await earningsApi.offer(id);
    const products = await earningsApi.promotions();
    const request = products.find((item) => item.courseId === id)?.promotionRequest ?? null;
    setPromotionRequest(request);
    fillPromotion(next, request);
    setOffer(next);
    setSaved(next.pendingPriceVnd ?? next.listPriceVnd);
    setPrice(String(next.pendingPriceVnd ?? next.listPriceVnd));
    resetPrice();
    void onSaved?.();
    toast.success(result.requiresReview
      ? "Đã lưu giá mới. Bấm “Gửi duyệt lại” để gửi Admin duyệt; khóa học vẫn bán theo giá cũ cho tới khi được duyệt."
      : "Đã cập nhật giá khóa học.");
    setMode("keep_percent");
    setCarriedSale("");
    choiceForm.reset();
  }
  async function guarded(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function cancelPrice() {
    setBusy(true);
    setError("");
    try {
      await earningsApi.cancelPrice(id);
      const next = await earningsApi.offer(id);
      setOffer(next);
      setPromotionRequest(next.promotionRequest ?? null);
      fillPromotion(next, next.promotionRequest ?? null);
      setSaved(next.listPriceVnd);
      setPrice(String(next.listPriceVnd));
      resetPrice();
      void onSaved?.();
      toast.success("Đã hủy giá mới.");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  /** `values` chụp trước khi ghi giá: ghi giá xong thì `fillPromotion` đổ lại form theo máy chủ. */
  async function writePromotion(values: PromoValues) {
    await earningsApi.promotion(id, {
      salePriceVnd: toNumber(values.salePrice),
      label: values.label.trim(),
      startsAt: new Date(values.startsAt).toISOString(),
      endsAt: new Date(values.endsAt).toISOString(),
      isActive: values.active,
    });
    // Đưa form về đúng số vừa gửi (ghi giá trước đó có thể đã đổ số khác vào).
    setLabel(values.label);
    setSalePrice(values.salePrice);
    setStartsAt(values.startsAt);
    setEndsAt(values.endsAt);
    setActive(values.active);
    promoLoaded.current = promoKey(values);
    const next = await earningsApi.offer(id);
    const product = (await earningsApi.promotions()).find((item) => item.courseId === id);
    setOffer(next);
    setPromotionRequest(product?.promotionRequest ?? null);
    void onSaved?.();
    toast.success(withCourse ? "Đã lưu khuyến mãi. Admin duyệt cùng khóa học khi bạn bấm “Gửi duyệt”." : next.pendingPriceVnd !== null ? "Đã gửi khuyến mãi cùng giá mới cho Admin duyệt." : "Đã gửi đề xuất khuyến mãi cho Admin duyệt.");
  }
  const promoValues: PromoValues = { label, salePrice, startsAt, endsAt, active };
  /** Nút "Lưu" chung: ghi giá rồi khuyến mãi, chỉ phần nào đã sửa. Không sửa gì thì không gọi API. */
  async function saveAll() {
    if (saved === null || offer === null || locked) return;
    const priceDirty = price.trim() !== String(saved);
    const promoVisible = (offer.pendingPriceVnd ?? offer.listPriceVnd) > 0;
    const promoDirty = promoVisible && promoKey(promoValues) !== promoLoaded.current;
    if (!priceDirty && !promoDirty) return;
    const priceOk = !priceDirty || [priceForm.validate(), choiceForm.validate()].every(Boolean);
    const promoOk = !promoDirty || promoForm.validate();
    if (!priceOk || !promoOk) throw new Error("Còn ô chưa hợp lệ ở phần Giá khóa học / Quản lý khuyến mãi.");
    setBusy(true);
    setError("");
    try {
      if (priceDirty && toNumber(price) !== saved) await writePrice();
      // Giá mới là 0 thì khuyến mãi tự gỡ — không gửi lại.
      if (promoDirty && !(priceDirty && toNumber(price) === 0)) await writePromotion(promoValues);
    } catch (e) {
      setError(apiErrorMessage(e));
      throw e;
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (!saveRef) return;
    saveRef.current = saveAll;
    return () => {
      saveRef.current = null;
    };
  });
  async function removePromotion() {
    setBusy(true);
    try {
      await earningsApi.removePromotion(id);
      const next = await earningsApi.offer(id);
      const product = (await earningsApi.promotions()).find((item) => item.courseId === id);
      setOffer(next);
      setPromotionRequest(product?.promotionRequest ?? null);
      void onSaved?.();
      toast.success(offer?.promotion ? "Đã gửi yêu cầu gỡ khuyến mãi cho Admin duyệt." : "Đã hủy đề xuất khuyến mãi.");
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  function applyDiscount(percent: number) {
    if (!saved) return;
    setSalePrice(String(Math.max(5_000, Math.floor(saved * (100 - percent) / 100_000) * 1_000)));
  }
  return (
    <Card className="min-w-0 overflow-hidden p-0">
      <section className="space-y-3 p-5">
      <h2 className="font-semibold text-foreground">Giá khóa học</h2>
      <p className="text-xs text-muted-foreground">
        Nhập 0 để phát hành miễn phí; giá lớn hơn 0 là mức học viên thanh toán
        một lần để mở toàn bộ khóa học.
      </p>
      <Field error={priceForm.errors.price} htmlFor="course-price" label="Giá (VND)">
        <input
          {...fieldA11y("course-price", priceForm.errors.price)}
          className={inputClassName}
          inputMode="numeric"
          value={price}
          disabled={busy || saved === null || locked}
          onChange={(e) => setPrice(e.target.value)}
        />
      </Field>
      <p className="text-xs text-muted-foreground">
        {saved === null || offer === null
          ? "Đang tải…"
          : offer.pendingPriceVnd !== null
            ? `Giá đang công khai: ${vnd(offer.listPriceVnd)}. Giá mới đã lưu, áp dụng sau khi Admin duyệt: ${vnd(offer.pendingPriceVnd)}`
          : saved === 0
            ? "Hiện miễn phí"
            : `Giá đã lưu: ${vnd(saved)}`}
        . Quyền học đã cấp trước đó vẫn được giữ.
      </p>
      {asksChoice && (
        <PriceChangeChoice carried={carried} price={nextPrice} mode={mode} onMode={setMode} salePrice={carriedSale} onSalePrice={setCarriedSale} error={choiceForm.errors.carriedSale} disabled={busy || locked} />
      )}
      {carried !== null && nextPrice === 0 && saved !== 0 && (
        <p className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs">Chuyển sang miễn phí sẽ gỡ khuyến mãi “{carried.label}”.</p>
      )}
      {locked && (
        <p className="rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
          Khóa học đang chờ Admin duyệt. Hãy hủy gửi duyệt nếu bạn cần sửa lại giá đề xuất.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
      <Button
        type="button"
        // Không khoá theo lỗi — bấm thì lỗi hiện dưới ô. Chỉ khoá khi chưa đổi gì.
        disabled={busy || saved === null || locked || (priceForm.valid && toNumber(price) === saved)}
        onClick={() => {
          const priceOk = priceForm.validate();
          const choiceOk = choiceForm.validate();
          if (priceOk && choiceOk) void guarded(writePrice);
        }}
      >
        {busy ? "Đang lưu…" : "Lưu giá"}
      </Button>
      {offer?.pendingPriceVnd != null && (
        <Button type="button" variant="outline" disabled={busy || locked} onClick={() => void cancelPrice()}>Hủy giá mới</Button>
      )}
      </div>
      </section>
      {offer !== null && (offer.pendingPriceVnd ?? offer.listPriceVnd) > 0 && (
        <section className="min-w-0 space-y-4 border-t border-border bg-muted/10 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-foreground">Quản lý khuyến mãi</h3>
              <p className="mt-1 text-xs text-muted-foreground">Đề xuất tên, giá và lịch ưu đãi cho khóa học. Thay đổi chỉ xuất hiện với học viên sau khi Admin duyệt.</p>
            </div>
            {offer && (
              <div className="text-right">
                <CoursePrice className="justify-end" priceVnd={offer.priceVnd} listPriceVnd={offer.listPriceVnd} />
                <PendingPrice pendingPriceVnd={offer.pendingPriceVnd} request={promotionRequest} />
              </div>
            )}
          </div>
          {promotionRequest?.status === "pending" && <div className="rounded-lg border border-primary/40 bg-primary/5 p-3 text-sm"><p className="font-semibold text-primary">{withCourse ? "Duyệt cùng khóa học" : promotionRequest.requiresPriceApproval ? "Đi cùng giá mới" : "Đang chờ Admin duyệt"}</p><p className="mt-1 text-xs text-muted-foreground">{withCourse ? "Admin xem và duyệt khuyến mãi trong cùng lượt “Gửi duyệt” khóa học; khóa công khai là ưu đãi áp dụng theo lịch." : promotionRequest.requiresPriceApproval ? "Admin duyệt giá và khuyến mãi cùng lúc sau khi bạn gửi duyệt. Giá công khai chưa thay đổi." : "Bạn có thể cập nhật đề xuất trong lúc chờ. Giá hiện tại trên Client chưa thay đổi cho đến khi Admin phê duyệt."}</p></div>}
          {promotionRequest?.status === "rejected" && <div className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm"><p className="font-semibold text-destructive">Đề xuất cần chỉnh sửa</p><p className="mt-1 text-xs text-muted-foreground">{promotionRequest.reviewReason || "Admin chưa phê duyệt đề xuất này."}</p></div>}
          {offer?.promotion && promotionRequest?.status !== "pending" && promotionRequest?.status !== "rejected" && <div className="rounded-lg border border-success/40 bg-success/5 p-3 text-sm"><p className="font-semibold text-success">Khuyến mãi đã được duyệt</p><p className="mt-1 text-xs text-muted-foreground">Ưu đãi đang theo lịch đã duyệt. Mọi chỉnh sửa hoặc yêu cầu gỡ sẽ được gửi lại cho Admin.</p></div>}
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            <Field error={promoForm.errors.label} htmlFor="promo-label" label="Tên chương trình" description="Từ 2 đến 60 ký tự."><input {...fieldA11y("promo-label", promoForm.errors.label)} className={inputClassName} value={label} onChange={(event) => setLabel(event.target.value)} /></Field>
            <Field error={promoForm.errors.salePrice} htmlFor="promo-price" label="Giá ưu đãi (VND)" description={`Từ 5.000 ₫ và thấp hơn giá ${offer.pendingPriceVnd !== null ? "đề xuất" : "niêm yết"}.`}><input {...fieldA11y("promo-price", promoForm.errors.salePrice)} className={inputClassName} inputMode="numeric" value={salePrice} onChange={(event) => setSalePrice(event.target.value)} /></Field>
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2"><span className="text-xs text-muted-foreground">Giảm nhanh:</span>{[10, 20, 25, 30, 50].map((percent) => <button key={percent} type="button" onClick={() => applyDiscount(percent)} className="rounded-full border border-border px-2.5 py-1 text-xs font-semibold hover:border-primary hover:text-primary">-{percent}%</button>)}</div>
            <Field error={promoForm.errors.startsAt} htmlFor="promo-starts" label="Bắt đầu"><input {...fieldA11y("promo-starts", promoForm.errors.startsAt)} className={inputClassName} type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} /></Field>
            <Field error={promoForm.errors.endsAt} htmlFor="promo-ends" label="Kết thúc"><input {...fieldA11y("promo-ends", promoForm.errors.endsAt)} className={inputClassName} type="datetime-local" value={endsAt} onChange={(event) => setEndsAt(event.target.value)} /></Field>
          </div>
          <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm"><input className="mt-0.5" type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} /><span><strong className="block">Cho phép áp dụng khuyến mãi</strong><span className="mt-0.5 block text-xs text-muted-foreground">Tắt để tạm dừng nhưng vẫn giữ tên, giá và lịch áp dụng.</span></span></label>
          <div className="flex flex-wrap gap-2 pb-1">
            <Button type="button" disabled={busy || locked} onClick={() => { if (promoForm.validate()) void guarded(() => writePromotion(promoValues)); }}>{busy ? "Đang gửi…" : promotionRequest?.status === "pending" ? "Cập nhật đề xuất" : withCourse ? "Lưu khuyến mãi" : offer?.promotion ? "Gửi thay đổi để duyệt" : "Gửi Admin duyệt"}</Button>
            {(offer?.promotion || promotionRequest?.status === "pending") && <Button type="button" variant="outline" disabled={busy || locked} onClick={() => void removePromotion()}>{offer?.promotion ? "Gửi yêu cầu gỡ" : "Hủy đề xuất"}</Button>}
          </div>
        </section>
      )}
    </Card>
  );
}
