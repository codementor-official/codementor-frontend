"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckIcon, MinusIcon } from "@phosphor-icons/react/ssr";
import type { BillingCycle, PlanCatalog, PlanOnSale } from "@codementor/types";
import { annualSaving, formatVnd } from "@codementor/utils";
import { CYCLE_LABEL, limitRows } from "@/features/workspace-billing/plan-presentation";
import s from "./landing.module.css";

type Action = { kind: "link"; href: string; label: string } | { kind: "closed"; label: string };

/** Same rules as /workspace/pricing: free opens the group board, paid goes to checkout. */
function actionFor(plan: PlanOnSale, cycle: BillingCycle): Action {
  const v = plan.version;
  if (plan.isDefault && v.monthlyPriceVnd === 0) return { kind: "link", href: "/workspace", label: "Tạo nhóm miễn phí" };
  if (!plan.isPurchasable) return { kind: "closed", label: "Tạm ngừng bán" };
  if (cycle === "year" && v.annualPriceVnd === null) return { kind: "closed", label: "Chỉ bán theo tháng" };
  return { kind: "link", href: `/workspace/billing/checkout?plan=${plan.id}&cycle=${cycle}`, label: `Chọn ${v.name}` };
}

function Price({ plan, cycle }: { plan: PlanOnSale; cycle: BillingCycle }) {
  const v = plan.version;
  const free = v.monthlyPriceVnd === 0;
  const amount = cycle === "year" && !free ? v.annualPriceVnd : v.monthlyPriceVnd;
  const saving = cycle === "year" && !free ? annualSaving(v.monthlyPriceVnd, v.annualPriceVnd) : null;
  return (
    <div className={s.planPrice}>
      {amount === null ? (
        <strong>—</strong>
      ) : (
        <>
          <strong>{formatVnd(amount)}</strong>
          {!free && <small>/ {CYCLE_LABEL[cycle]}</small>}
        </>
      )}
      {saving && <p>{formatVnd(saving.perMonth)} / tháng · tiết kiệm {saving.percent}%</p>}
    </div>
  );
}

function ActionCell({ plan, cycle }: { plan: PlanOnSale; cycle: BillingCycle }) {
  const action = actionFor(plan, cycle);
  return (
    <div className={s.planAction}>
      {action.kind === "closed" ? (
        <em>{action.label}</em>
      ) : (
        <Link href={action.href} className={s.quiet}>
          {action.label}
        </Link>
      )}
    </div>
  );
}

/** `catalog === null` means the public plan endpoint could not be reached or has no plans. */
export function Pricing({ catalog }: { catalog: PlanCatalog | null }) {
  const [cycle, setCycle] = useState<BillingCycle>("month");
  const plans = catalog?.plans ?? [];
  const hasYear = plans.some((p) => p.version.annualPriceVnd !== null);
  const rows = plans.length ? limitRows(plans[0].version.entitlements).map((r) => ({ key: r.key, label: r.label })) : [];
  const valueOf = (plan: PlanOnSale, key: string) => limitRows(plan.version.entitlements).find((r) => r.key === key)?.value ?? "—";
  const features = catalog?.features ?? [];
  const fairUse = plans.some((p) => p.version.entitlements.maxMembersPerGroup === null);

  return (
    <section id="bang-gia" aria-labelledby="pricing-title" className={s.section}>
      <div className={s.wrap}>
        <div className={s.headRow}>
          <div className={s.head}>
            <h2 id="pricing-title" className={s.h2}>
              Gói cho nhóm học.
            </h2>
            <p className={s.lede}>Học khóa học không cần gói. Gói chỉ áp dụng cho nhóm bạn làm Chủ nhóm.</p>
          </div>
          {hasYear && (
            <fieldset className={s.cycle}>
              <legend className="sr-only">Chu kỳ thanh toán</legend>
              {(["month", "year"] as const).map((option) => (
                <label key={option}>
                  <input type="radio" name="landing-cycle" checked={cycle === option} onChange={() => setCycle(option)} />
                  Theo {CYCLE_LABEL[option]}
                </label>
              ))}
            </fieldset>
          )}
        </div>

        {!catalog ? (
          <p role="status" className={s.state}>
            Chưa tải được bảng giá lúc này. <Link href="/workspace/pricing">Mở trang gói nhóm học</Link> để xem.
          </p>
        ) : (
          <>
            <table className={s.priceTable}>
              <caption className="sr-only">So sánh các gói nhóm học, giá theo {CYCLE_LABEL[cycle]}</caption>
              <thead>
                <tr>
                  <td />
                  {plans.map((plan) => (
                    <th key={plan.id} scope="col" data-recommended={plan.isRecommended || undefined}>
                      <div className={s.planName}>
                        {plan.version.name}
                        {plan.isRecommended && <small>Đề xuất</small>}
                      </div>
                      <p className={s.planTagline}>{plan.version.tagline}</p>
                      <Price plan={plan} cycle={cycle} />
                      <ActionCell plan={plan} cycle={cycle} />
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key}>
                    <th scope="row">{row.label}</th>
                    {plans.map((plan) => (
                      <td key={plan.id} data-recommended={plan.isRecommended || undefined}>
                        {valueOf(plan, row.key)}
                      </td>
                    ))}
                  </tr>
                ))}
                {features.map((feature) => (
                  <tr key={feature.key}>
                    <th scope="row">
                      {feature.label}
                      {feature.status === "planned" && " (sắp ra mắt)"}
                    </th>
                    {plans.map((plan) => {
                      const has = plan.version.entitlements.features.includes(feature.key);
                      return (
                        <td key={plan.id} data-recommended={plan.isRecommended || undefined}>
                          {has ? (
                            <CheckIcon className={`size-4 ${s.yes}`} aria-label="Có" />
                          ) : (
                            <MinusIcon className={`size-4 ${s.no}`} aria-label="Không" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            <div className={s.planStack}>
              {plans.map((plan) => (
                <article key={plan.id} className={s.planCard} data-recommended={plan.isRecommended || undefined}>
                  <h3 className={s.planName}>
                    {plan.version.name}
                    {plan.isRecommended && <small>Đề xuất</small>}
                  </h3>
                  <p className={s.planTagline}>{plan.version.tagline}</p>
                  <Price plan={plan} cycle={cycle} />
                  <dl>
                    {rows.map((row) => (
                      <div key={row.key}>
                        <dt>{row.label}</dt>
                        <dd>{valueOf(plan, row.key)}</dd>
                      </div>
                    ))}
                    {features.map((feature) => (
                      <div key={feature.key}>
                        <dt>{feature.label}</dt>
                        <dd>
                          {plan.version.entitlements.features.includes(feature.key) ? (
                            <CheckIcon className={`size-4 ${s.yes}`} aria-label="Có" />
                          ) : (
                            <MinusIcon className={`size-4 ${s.no}`} aria-label="Không" />
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <ActionCell plan={plan} cycle={cycle} />
                </article>
              ))}
            </div>

            <div className={s.priceNote}>
              <span>
                Mỗi kỳ thanh toán một lần qua VNPAY hoặc MoMo; gia hạn thủ công, không tự trừ tiền.
                {fairUse && " Thành viên không giới hạn áp dụng chính sách sử dụng hợp lý."}
              </span>
              <Link href="/workspace/pricing">So sánh chi tiết các gói</Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
