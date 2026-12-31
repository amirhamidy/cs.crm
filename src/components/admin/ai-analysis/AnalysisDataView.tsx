"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Minus,
  TrendingUp,
} from "lucide-react";
import type {
  AnalysisSection,
  CustomersData,
  OrdersData,
  PercentChange,
  ProductionData,
  PurchasingData,
  SalesData,
  WarehouseData,
} from "@/types/aiAnalysis";

/* ------------------------------- کمکی‌ها ------------------------------- */

const numFmt = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });

function fa(value: unknown, fallback = "—"): string {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return numFmt.format(value);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

const STAGE_LABELS: Record<string, string> = {
  marketing_review: "بازبینی بازاریابی",
  coordination_intake: "پذیرش هماهنگی",
  accounting_credit: "اعتبارسنجی مالی",
  warehouse: "انبار",
  coordination_confirm: "تأیید هماهنگی",
  shipping: "ارسال",
  accounting_collection: "وصول مالی",
};

const ORDER_STATUS_LABELS: Record<string, string> = {
  active: "فعال",
  completed: "تکمیل‌شده",
  cancelled: "لغوشده",
};

const PURCHASE_STATUS_LABELS: Record<string, string> = {
  pending: "در انتظار",
  in_progress: "در حال انجام",
  completed: "تکمیل‌شده",
  cancelled: "لغوشده",
};

const QC_STATUS_LABELS: Record<string, string> = {
  pending: "در انتظار بررسی",
  approved: "تأیید شده",
  rejected: "رد شده",
};

const TRANSACTION_LABELS: Record<string, string> = {
  stock_in: "ورود به انبار",
  stock_out: "خروج از انبار",
  initial: "موجودی اولیه",
};

function labelOf(map: Record<string, string>, key: unknown): string {
  if (typeof key !== "string" || !key) return "نامشخص";
  return map[key] ?? key;
}

/* ------------------------------ اجزای پایه ------------------------------ */

function DataCard({
  title,
  icon,
  children,
  className = "",
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-border bg-muted/30 p-3 flex flex-col gap-2.5 ${className}`}
    >
      <div className="flex items-center gap-2 text-[12.5px] font-medium text-foreground/80">
        {icon}
        <span>{title}</span>
      </div>
      {children}
    </div>
  );
}

function StatTile({
  label,
  value,
  hint,
  change,
}: {
  label: string;
  value: string;
  hint?: string;
  change?: PercentChange | null;
}) {
  const dir = change?.direction;
  const pct = typeof change?.percent === "number" ? change.percent : null;
  return (
    <div className="rounded-lg border border-border bg-background/60 px-3 py-2.5 flex flex-col gap-1 min-w-0">
      <span className="text-[11.5px] text-muted-foreground truncate">{label}</span>
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[17px] font-semibold leading-none tabular-nums">{value}</span>
        {dir && pct !== null && (
          <span
            className={`inline-flex items-center gap-0.5 text-[11px] leading-none px-1.5 py-0.5 rounded-full ${
              dir === "up"
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                : dir === "down"
                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                  : "bg-muted text-muted-foreground"
            }`}
          >
            {dir === "up" ? (
              <ArrowUpRight className="size-3" />
            ) : dir === "down" ? (
              <ArrowDownRight className="size-3" />
            ) : (
              <Minus className="size-3" />
            )}
            {fa(pct)}٪
          </span>
        )}
      </div>
      {hint && <span className="text-[11px] text-muted-foreground truncate">{hint}</span>}
    </div>
  );
}

function EmptyHint({ text = "داده‌ای برای نمایش وجود ندارد." }: { text?: string }) {
  return <div className="text-[12px] text-muted-foreground py-1">{text}</div>;
}

/** ردیف میله‌ای برای مقایسه‌ی مقادیر */
function BarList({
  rows,
  unit = "",
}: {
  rows: { label: string; value: number; sub?: string }[];
  unit?: string;
}) {
  if (!rows.length) return <EmptyHint />;
  const max = Math.max(...rows.map((r) => Math.abs(r.value) || 0), 1);
  return (
    <div className="flex flex-col gap-2">
      {rows.map((row, idx) => (
        <div key={`${row.label}-${idx}`} className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="truncate">{row.label}</span>
            <span className="tabular-nums text-muted-foreground shrink-0">
              {fa(row.value)}
              {unit ? ` ${unit}` : ""}
              {row.sub ? ` · ${row.sub}` : ""}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-primary/70"
              style={{ width: `${Math.max(2, (Math.abs(row.value) / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

/** نمودار میله‌ای ساده برای نقاط سری زمانی */
function PointsChart({ points }: { points: { label: string; value: number }[] }) {
  if (!points.length) return <EmptyHint text="در این بازه فروشی ثبت نشده است." />;
  const max = Math.max(...points.map((p) => p.value || 0), 1);
  return (
    <div className="flex items-end gap-1.5 h-32 overflow-x-auto pb-1" dir="ltr">
      {points.map((p, idx) => (
        <div
          key={`${p.label}-${idx}`}
          className="flex flex-col items-center justify-end gap-1 min-w-[34px] h-full"
          title={`${p.label}: ${fa(p.value)}`}
        >
          <span className="text-[10px] text-muted-foreground tabular-nums leading-none">
            {p.value > 0 ? fa(p.value) : ""}
          </span>
          <div
            className="w-5 rounded-t-md bg-primary/70 min-h-[2px]"
            style={{ height: `${Math.max(2, (p.value / max) * 100)}%` }}
          />
          <span className="text-[10px] text-muted-foreground truncate max-w-[56px]">
            {p.label}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------ هر بخش ------------------------------ */

function SalesView({ data }: { data: SalesData }) {
  const chart = data.sales_chart;
  const points = asArray<{ key?: string; label?: string; value?: number }>(
    chart?.points,
  ).map((p) => ({
    label: String(p.label ?? p.key ?? ""),
    value: typeof p.value === "number" ? p.value : 0,
  }));
  const cancelled = data.cancelled_by_department;
  const items = asArray<{ name?: string; count?: number }>(cancelled?.items);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <DataCard title="روند فروش" icon={<TrendingUp className="size-3.5" />} className="sm:col-span-2">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="text-muted-foreground">
            مجموع بازه: <b className="text-foreground tabular-nums">{fa(chart?.total)}</b>
          </span>
          {chart?.period && (
            <span className="text-muted-foreground">{String(chart.period)}</span>
          )}
        </div>
        {chart?.empty ? (
          <EmptyHint text="در این بازه فروشی ثبت نشده است." />
        ) : (
          <PointsChart points={points} />
        )}
      </DataCard>

      <DataCard
        title="سفارش‌های لغوشده به تفکیک واحد"
        icon={<AlertTriangle className="size-3.5" />}
        className="sm:col-span-2"
      >
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="text-muted-foreground">
            مجموع: <b className="text-foreground tabular-nums">{fa(cancelled?.total)}</b>
          </span>
          {cancelled?.period && (
            <span className="text-muted-foreground">{String(cancelled.period)}</span>
          )}
        </div>
        <BarList
          rows={items.map((it) => ({
            label: String(it.name ?? "نامشخص"),
            value: typeof it.count === "number" ? it.count : 0,
          }))}
          unit="سفارش"
        />
      </DataCard>
    </div>
  );
}

function CustomersView({ data }: { data: CustomersData }) {
  const summary = data.summary;
  const sources = data.sources;
  const items = asArray<{ name?: string; count?: number; percent?: number }>(sources?.items);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <DataCard title="خلاصه" icon={<Boxes className="size-3.5" />} className="sm:col-span-2">
        <div className="grid gap-2 sm:grid-cols-3">
          <StatTile
            label="کارکنان"
            value={fa(summary?.employees?.count)}
            change={summary?.employees?.change}
          />
          <StatTile
            label="مشتریان فعال"
            value={fa(summary?.active_customers?.count)}
            hint={
              summary?.active_customers?.percent !== undefined
                ? `از ${fa(summary?.active_customers?.total)} (${fa(
                    summary?.active_customers?.percent,
                  )}٪)`
                : undefined
            }
            change={summary?.active_customers?.change}
          />
          <StatTile
            label="پروژه‌های در جریان"
            value={fa(summary?.projects_in_progress?.count)}
            change={summary?.projects_in_progress?.change}
          />
        </div>
      </DataCard>

      <DataCard title="منابع جذب مشتری" className="sm:col-span-2">
        <BarList
          rows={items.map((it) => ({
            label: String(it.name ?? "نامشخص"),
            value: typeof it.count === "number" ? it.count : 0,
            sub:
              typeof it.percent === "number" ? `${fa(it.percent)}٪` : undefined,
          }))}
        />
        {sources?.period && (
          <span className="text-[11px] text-muted-foreground">
            بازه: {String(sources.period)}
          </span>
        )}
      </DataCard>
    </div>
  );
}

function WarehouseView({ data }: { data: WarehouseData }) {
  const sample = asArray<{
    product__name?: string;
    warehouse__name?: string;
    current_quantity?: number;
    minimum_stock?: number;
  }>(data.low_stock_sample);
  const transactions = asArray<{
    transaction_type?: string;
    count?: number;
    quantity?: number;
  }>(data.transactions);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <DataCard title="خلاصه موجودی" icon={<Boxes className="size-3.5" />}>
        <StatTile label="کالاهای زیر حد حداقل موجودی" value={fa(data.low_stock_count)} />
      </DataCard>

      <DataCard title="گردش انبار در بازه">
        <BarList
          rows={transactions.map((t) => ({
            label: labelOf(TRANSACTION_LABELS, t.transaction_type),
            value: typeof t.count === "number" ? t.count : 0,
            sub:
              typeof t.quantity === "number"
                ? `تعداد ${fa(t.quantity)}`
                : undefined,
          }))}
          unit="تراکنش"
        />
      </DataCard>

      <DataCard title="نمونه کالاهای کم‌موجودی" className="sm:col-span-2">
        {sample.length === 0 ? (
          <EmptyHint text="کالای کم‌موجودی وجود ندارد." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] border-collapse">
              <thead>
                <tr className="text-muted-foreground text-right">
                  <th className="py-1.5 pe-2 font-medium">کالا</th>
                  <th className="py-1.5 pe-2 font-medium">انبار</th>
                  <th className="py-1.5 pe-2 font-medium">موجودی</th>
                  <th className="py-1.5 font-medium">حداقل</th>
                </tr>
              </thead>
              <tbody>
                {sample.map((row, idx) => (
                  <tr key={idx} className="border-t border-border/70">
                    <td className="py-1.5 pe-2">{row.product__name ?? "—"}</td>
                    <td className="py-1.5 pe-2 text-muted-foreground">
                      {row.warehouse__name ?? "—"}
                    </td>
                    <td className="py-1.5 pe-2 tabular-nums text-rose-600 dark:text-rose-400">
                      {fa(row.current_quantity)}
                    </td>
                    <td className="py-1.5 tabular-nums text-muted-foreground">
                      {fa(row.minimum_stock)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataCard>
    </div>
  );
}

function ProductionView({ data }: { data: ProductionData }) {
  const machines = asArray<{
    machine__name?: string;
    hours?: number;
    produced?: number;
    waste?: number;
    standard_production?: number;
    standard_waste?: number;
  }>(data.machines);

  return (
    <DataCard title="عملکرد دستگاه‌ها" icon={<Boxes className="size-3.5" />}>
      {machines.length === 0 ? (
        <EmptyHint text="داده‌ای از تولید در این بازه ثبت نشده است." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-[12px] border-collapse">
            <thead>
              <tr className="text-muted-foreground text-right">
                <th className="py-1.5 pe-2 font-medium">دستگاه</th>
                <th className="py-1.5 pe-2 font-medium">ساعت کار</th>
                <th className="py-1.5 pe-2 font-medium">تولید</th>
                <th className="py-1.5 pe-2 font-medium">استاندارد تولید</th>
                <th className="py-1.5 pe-2 font-medium">ضایعات</th>
                <th className="py-1.5 font-medium">استاندارد ضایعات</th>
              </tr>
            </thead>
            <tbody>
              {machines.map((m, idx) => (
                <tr key={idx} className="border-t border-border/70">
                  <td className="py-1.5 pe-2">{m.machine__name ?? "—"}</td>
                  <td className="py-1.5 pe-2 tabular-nums">{fa(m.hours)}</td>
                  <td className="py-1.5 pe-2 tabular-nums">{fa(m.produced)}</td>
                  <td className="py-1.5 pe-2 tabular-nums text-muted-foreground">
                    {fa(m.standard_production)}
                  </td>
                  <td className="py-1.5 pe-2 tabular-nums">{fa(m.waste)}</td>
                  <td className="py-1.5 tabular-nums text-muted-foreground">
                    {fa(m.standard_waste)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DataCard>
  );
}

function OrdersView({ data }: { data: OrdersData }) {
  const rows = asArray<{ stage?: string; status?: string; count?: number }>(
    data.open_by_stage_and_status,
  );
  const stale = asArray<{ stage?: string; count?: number }>(data.not_updated_for_7_days);
  const payments = data.payments_in_period;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <DataCard title="پرداخت‌های بازه">
        <div className="grid gap-2 grid-cols-2">
          <StatTile label="تعداد پرداخت" value={fa(payments?.count)} />
          <StatTile label="مبلغ کل" value={fa(payments?.total)} />
        </div>
      </DataCard>

      <DataCard title="سفارش‌های بدون تغییر بیش از ۷ روز">
        <BarList
          rows={stale.map((s) => ({
            label: labelOf(STAGE_LABELS, s.stage),
            value: typeof s.count === "number" ? s.count : 0,
          }))}
          unit="سفارش"
        />
      </DataCard>

      <DataCard title="سفارش‌های باز به تفکیک مرحله و وضعیت" className="sm:col-span-2">
        {rows.length === 0 ? (
          <EmptyHint text="سفارش بازی وجود ندارد." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] border-collapse">
              <thead>
                <tr className="text-muted-foreground text-right">
                  <th className="py-1.5 pe-2 font-medium">مرحله</th>
                  <th className="py-1.5 pe-2 font-medium">وضعیت</th>
                  <th className="py-1.5 font-medium">تعداد</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, idx) => (
                  <tr key={idx} className="border-t border-border/70">
                    <td className="py-1.5 pe-2">{labelOf(STAGE_LABELS, r.stage)}</td>
                    <td className="py-1.5 pe-2 text-muted-foreground">
                      {labelOf(ORDER_STATUS_LABELS, r.status)}
                    </td>
                    <td className="py-1.5 tabular-nums">{fa(r.count)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DataCard>
    </div>
  );
}

function PurchasingView({ data }: { data: PurchasingData }) {
  const tasks = asArray<{ status?: string; count?: number }>(data.purchase_tasks_by_status);
  const qc = asArray<{ status?: string; count?: number }>(data.quality_control_by_status);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <DataCard title="تسک‌های خرید به تفکیک وضعیت">
        <BarList
          rows={tasks.map((t) => ({
            label: labelOf(PURCHASE_STATUS_LABELS, t.status),
            value: typeof t.count === "number" ? t.count : 0,
          }))}
          unit="تسک"
        />
      </DataCard>
      <DataCard title="کنترل کیفیت به تفکیک وضعیت">
        <BarList
          rows={qc.map((q) => ({
            label: labelOf(QC_STATUS_LABELS, q.status),
            value: typeof q.count === "number" ? q.count : 0,
          }))}
          unit="مورد"
        />
      </DataCard>
    </div>
  );
}

/* ------------------------------ ورودی اصلی ------------------------------ */

export default function AnalysisDataView({
  section,
  data,
}: {
  section: AnalysisSection;
  data: Record<string, unknown> | null | undefined;
}) {
  if (!data || typeof data !== "object") return null;
  const safe = asRecord(data);

  switch (section) {
    case "sales":
      return <SalesView data={safe as SalesData} />;
    case "customers":
      return <CustomersView data={safe as CustomersData} />;
    case "warehouse":
      return <WarehouseView data={safe as WarehouseData} />;
    case "production":
      return <ProductionView data={safe as ProductionData} />;
    case "orders":
      return <OrdersView data={safe as OrdersData} />;
    case "purchasing":
      return <PurchasingView data={safe as PurchasingData} />;
    default:
      return null;
  }
}
