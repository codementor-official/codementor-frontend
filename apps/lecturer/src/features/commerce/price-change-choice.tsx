import type { PromotionPriceMode } from "@codementor/types";
import { Field, fieldA11y } from "@codementor/ui";
import { MIN_PAID_PRICE_VND, scaledSalePrice, type FieldError } from "@codementor/utils";
import { inputClassName } from "@/components/form/field";
import { vnd } from "./api";

export interface CarriedPromotion {
  label: string;
  salePriceVnd: number;
  /** Giá niêm yết mà giá ưu đãi này được tính trên đó. */
  basePriceVnd: number;
}

const percentOff = (sale: number, base: number) => Math.round((1 - sale / base) * 100);

/** Đổi giá niêm yết khi đang có ưu đãi: giảng viên phải nói ưu đãi đi theo thế nào. */
export function PriceChangeChoice({ carried, price, mode, onMode, salePrice, onSalePrice, error, disabled }: {
  carried: CarriedPromotion;
  price: number;
  mode: PromotionPriceMode;
  onMode: (mode: PromotionPriceMode) => void;
  salePrice: string;
  onSalePrice: (value: string) => void;
  error: FieldError;
  disabled: boolean;
}) {
  const scaled = scaledSalePrice(carried.salePriceVnd, carried.basePriceVnd, price);
  const fits = (sale: number) => sale >= MIN_PAID_PRICE_VND && sale < price;
  const result = (sale: number) => (fits(sale) ? `${vnd(sale)} (giảm ${percentOff(sale, price)}%)` : "không hợp lệ với giá mới");
  const options: { value: PromotionPriceMode; title: string; detail: string; blocked?: boolean }[] = [
    { value: "keep_percent", title: `Giữ mức giảm ${percentOff(carried.salePriceVnd, carried.basePriceVnd)}%`, detail: result(scaled), blocked: !fits(scaled) },
    { value: "keep_price", title: `Giữ giá ưu đãi ${vnd(carried.salePriceVnd)}`, detail: result(carried.salePriceVnd), blocked: !fits(carried.salePriceVnd) },
    { value: "custom", title: "Nhập giá ưu đãi khác", detail: "Tên chương trình và lịch áp dụng giữ nguyên" },
    { value: "remove", title: "Gỡ khuyến mãi", detail: `Học viên trả ${vnd(price)}` },
  ];
  return (
    <fieldset className="space-y-2 rounded-lg border-2 border-primary/50 bg-primary/5 p-3" disabled={disabled}>
      <legend className="px-1 text-sm font-semibold">Khuyến mãi đi theo giá mới thế nào?</legend>
      <p className="text-xs text-muted-foreground">
        “{carried.label}”: {vnd(carried.salePriceVnd)} trên giá {vnd(carried.basePriceVnd)}.
      </p>
      {options.map((option) => (
        <label className={`flex items-start gap-2.5 rounded-lg border bg-background p-2.5 text-sm ${mode === option.value ? "border-primary" : "border-border"} ${option.blocked ? "opacity-60" : ""}`} key={option.value}>
          <input checked={mode === option.value} className="mt-1 accent-primary" disabled={option.blocked} name="promotion-mode" onChange={() => onMode(option.value)} type="radio" />
          <span><strong className="block">{option.title}</strong><span className="block text-xs text-muted-foreground">{option.detail}</span></span>
        </label>
      ))}
      {mode === "custom" && (
        <Field error={error} htmlFor="carried-sale-price" label="Giá ưu đãi mới (VND)">
          <input {...fieldA11y("carried-sale-price", error)} className={inputClassName} inputMode="numeric" onChange={(event) => onSalePrice(event.target.value)} value={salePrice} />
        </Field>
      )}
      {error && mode !== "custom" && <p className="text-xs text-destructive" role="alert">{error}</p>}
    </fieldset>
  );
}
