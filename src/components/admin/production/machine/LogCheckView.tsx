"use client";
import { useEffect, useState } from "react";
import { ErrorBox, EmptyState } from "@/components/ui/States";
import { errMsg, fa, getLogCheck, hoursText, isoToJalaliDate, listMachines, type LogCheckRow, type MachineRef } from "@/lib/machineApi";
import { todayGregorian } from "@/components/admin/production/shared";
import { BTN, Card, DateField, SelectField, Loading, Note, Table } from "./ui";

const REASON = { device_not_linked: "دستگاه به ماشین متصل نیست", no_times: "ساعت شروع/پایان ثبت نشده" } as const;

export default function LogCheckView() {
  const t = todayGregorian();
  const [from, setFrom] = useState(t); const [to, setTo] = useState(t);
  const [machines, setMachines] = useState<MachineRef[]>([]); const [machine, setMachine] = useState("");
  const [rows, setRows] = useState<LogCheckRow[] | null>(null);
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  useEffect(() => { listMachines().then(setMachines).catch(() => {}); }, []);
  const run = async () => {
    if (from > to) return setErr("بازه تاریخ نامعتبر است");
    setBusy(true); setErr(null);
    try { setRows(await getLogCheck({ date_from: from, date_to: to, machine_id: machine ? Number(machine) : undefined })); }
    catch (e) { setErr(errMsg(e)); setRows(null); } finally { setBusy(false); }
  };
  const diffCls = (d: number | null) => d === null ? "" : d < 0 ? "text-rose-500" : d > 0 ? "text-amber-600" : "text-emerald-600";
  return (
    <div className="space-y-3">
      <Card><div className="flex flex-wrap items-end gap-3">
        <DateField label="از" value={from} onChange={setFrom} /><DateField label="تا" value={to} onChange={setTo} />
        <SelectField label="ماشین" options={machines.map((m) => ({ id: m.id, label: m.name }))} value={machine} onChange={setMachine} placeholder="همه ماشین‌ها" />
        <button className={BTN} onClick={run} disabled={busy}>مقایسه</button>
      </div></Card>
      <Note>مقایسه تولید ثبت‌شده با مقدار مورد انتظار دستگاه (تخمینی). اختلاف = تولید + ضایعات ثبت‌شده منهای مقدار مورد انتظار.</Note>
      <ErrorBox message={err} />
      {busy && <Loading />}
      {rows && !busy && (rows.length === 0 ? <EmptyState title="سابقه‌ای نیست" /> : (
        <Card><Table head={["تاریخ", "ماشین", "اپراتور", "محصول", "ثبت‌شده (تولید+ضایعات)", "مورد انتظار (تخمینی)", "اختلاف", "ساعت ثبت‌شده", "ساعت دستگاه", "اختلاف ساعت", "توضیح"]}>
          {rows.map((r) => (
            <tr key={r.log_id}>
              <td>{isoToJalaliDate(r.date)}</td><td>{r.machine?.name ?? "—"}</td><td>{r.employee_name}</td><td>{r.product_name}</td>
              <td>{fa(r.entered_total)}</td><td>{r.device?.expected_pieces == null ? "—" : fa(r.device.expected_pieces)}</td>
              <td className={`font-extrabold ${diffCls(r.difference_vs_expected)}`} dir="ltr">{r.difference_vs_expected === null ? "—" : fa(r.difference_vs_expected)}</td>
              <td>{hoursText(r.hours_worked)}</td><td>{r.device ? hoursText(r.device.run_hours) : "—"}</td>
              <td dir="ltr">{r.hours_difference === null ? "—" : fa(r.hours_difference, 2)}</td>
              <td className="text-[10.5px] text-gray-400">{r.reason ? REASON[r.reason] : ""}</td>
            </tr>
          ))}
        </Table></Card>
      ))}
    </div>
  );
}
