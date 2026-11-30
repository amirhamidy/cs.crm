"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { ErrorBox, EmptyState } from "@/components/ui/States";
import { downloadMachineReportCsv, errMsg, fa, getMachineReport, hoursText, isoDateTime, type GroupBy, type MachineReport, type ReportQuery } from "@/lib/machineApi";
import { todayGregorian } from "@/components/admin/production/shared";
import { BTN, BTN2, Card, DateField, Field, INPUT, Loading, Note, Table, SelectField } from "./ui";

const GROUPS: [GroupBy, string][] = [["day", "روزانه"], ["week", "هفتگی"], ["month", "ماهانه"], ["year", "سالانه"]];

export default function ReportView() {
  const t = todayGregorian();
  const [from, setFrom] = useState(t.slice(0, 8) + "01");
  const [to, setTo] = useState(t);
  const [group, setGroup] = useState<GroupBy>("day");
  const [device, setDevice] = useState("");
  const [gap, setGap] = useState("300");
  const [seg, setSeg] = useState(false);
  const [data, setData] = useState<MachineReport | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const q = (): ReportQuery => ({
    group_by: group, date_from: from, date_to: to, gap: Number(gap) || 300,
    device_id: device ? Number(device) : undefined, include_segments: seg || undefined,
  });
  const validate = () => {
    if (!from || !to || from > to) return "بازه تاریخ نامعتبر است";
    const days = (Date.parse(to) - Date.parse(from)) / 864e5 + 1;
    if (group === "day" && days > 400) return "در گزارش روزانه حداکثر ۴۰۰ روز مجاز است";
    if (days > 3650) return "حداکثر بازه ۱۰ سال است";
    const g = Number(gap); if (g < 1 || g > 86400) return "فاصله مجاز باید بین ۱ تا ۸۶۴۰۰ ثانیه باشد";
    return null;
  };
  const run = async () => {
    const v = validate(); if (v) return setErr(v);
    setBusy(true); setErr(null);
    try { setData(await getMachineReport(q())); } catch (e) { setErr(errMsg(e)); setData(null); }
    finally { setBusy(false); }
  };
  const csv = async () => {
    const v = validate(); if (v) return setErr(v);
    try { await downloadMachineReportCsv(q()); } catch (e) { setErr(errMsg(e)); }
  };

  return (
    <div className="space-y-3">
      <Card>
        <div className="flex flex-wrap items-end gap-3">
          <DateField label="از" value={from} onChange={setFrom} />
          <DateField label="تا" value={to} onChange={setTo} />
          <SelectField label="گروه‌بندی" options={GROUPS.map(([k, l], i) => ({ id: i, label: l }))} value={String(GROUPS.findIndex(([k]) => k === group))} onChange={(v) => v !== "" && setGroup(GROUPS[Number(v)][0])} width="min-w-[150px]" />
          <Field label="شناسه دستگاه (اختیاری)"><input className={`${INPUT} w-32`} inputMode="numeric" value={device} onChange={(e) => setDevice(e.target.value.replace(/\D/g, ""))} /></Field>
          <Field label="فاصله مجاز بین پیام‌ها (ثانیه)"><input className={`${INPUT} w-28`} inputMode="numeric" value={gap} onChange={(e) => setGap(e.target.value.replace(/\D/g, ""))} /></Field>
          <label className="flex items-center gap-1.5 pb-2 text-[11px] font-bold text-gray-500"><input type="checkbox" checked={seg} onChange={(e) => setSeg(e.target.checked)} />بازه‌های کارکرد</label>
          <button className={BTN} onClick={run} disabled={busy}>{busy ? "…" : "نمایش گزارش"}</button>
          <button className={`${BTN2} flex items-center gap-1`} onClick={csv}><Download size={13} />CSV</button>
        </div>
      </Card>
      <Note>تعداد «شات» برابر تعداد پیام‌های دستگاه در حالت کار است؛ این فرض هنوز با شمارنده واقعی دستگاه تطبیق داده نشده و مقادیر تخمینی‌اند.</Note>
      <ErrorBox message={err} />
      {busy && <Loading />}
      {data && !busy && (
        <>
          <Card>
            <h3 className="mb-2 text-[13px] font-extrabold text-gray-800 dark:text-white">جمع کل بازه</h3>
            {data.totals.length === 0 ? <EmptyState title="داده‌ای نیست" /> : (
              <Table head={["ماشین", "دستگاه", "شات (تخمینی)", "سیکل", "کارکرد", "خاموشی", "بدون داده", "تعویض قالب", "اولین پیام", "آخرین پیام"]}>
                {data.totals.map((r) => (
                  <tr key={r.device_id}>
                    <td>{r.machine?.name ?? "بدون ماشین"}</td><td>{fa(r.device_id)}</td><td>{fa(r.messages)}</td><td>{fa(r.cycles)}</td>
                    <td>{hoursText(r.run_hours)}</td><td>{hoursText(r.off_hours)}</td><td>{hoursText(r.no_data_hours)}</td>
                    <td>{hoursText(r.mold_change_hours ?? 0)}</td><td>{isoDateTime(r.first_message)}</td><td>{isoDateTime(r.last_message)}</td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
          <Card>
            <h3 className="mb-2 text-[13px] font-extrabold text-gray-800 dark:text-white">به تفکیک دوره ({fa(data.periods.length)})</h3>
            <Table head={["دوره", "ماشین", "شات (تخمینی)", "سیکل", "کارکرد", "خاموشی", "بدون داده", "تعویض قالب"]}>
              {data.periods.flatMap((p) => p.devices.map((d) => (
                <tr key={p.key + d.device_id}>
                  <td>{p.label}</td><td>{d.machine?.name ?? `دستگاه ${fa(d.device_id)}`}</td><td>{fa(d.messages)}</td><td>{fa(d.cycles)}</td>
                  <td>{hoursText(d.run_hours)}</td><td>{hoursText(d.off_hours)}</td><td>{hoursText(d.no_data_hours)}</td><td>{hoursText(d.mold_change_hours ?? 0)}</td>
                </tr>
              )))}
            </Table>
          </Card>
        </>
      )}
    </div>
  );
}
