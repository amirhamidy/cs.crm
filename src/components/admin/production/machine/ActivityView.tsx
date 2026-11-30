"use client";
import { useEffect, useState } from "react";
import { ErrorBox } from "@/components/ui/States";
import { errMsg, fa, getActivity, hoursText, isoDateTime, isoTime, listMachines, type MachineActivity, type MachineRef } from "@/lib/machineApi";
import { todayGregorian } from "@/components/admin/production/shared";
import { BTN, Card, DateField, SelectField, Loading, Note, Stat, Table } from "./ui";

export default function ActivityView() {
  const [machines, setMachines] = useState<MachineRef[]>([]);
  const [machine, setMachine] = useState("");
  const [date, setDate] = useState(todayGregorian());
  const [data, setData] = useState<MachineActivity | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { listMachines().then(setMachines).catch((e) => setErr(errMsg(e))); }, []);

  const run = async () => {
    if (!machine) return setErr("ماشین را انتخاب کنید");
    setBusy(true); setErr(null);
    try { setData(await getActivity({ machine_id: Number(machine), date })); } catch (e) { setErr(errMsg(e)); setData(null); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-3">
      <Card><div className="flex flex-wrap items-end gap-3">
        <SelectField label="ماشین" options={machines.map((m) => ({ id: m.id, label: m.name }))} value={machine} onChange={setMachine} />
        <DateField label="تاریخ" value={date} onChange={setDate} />
        <button className={BTN} onClick={run} disabled={busy}>نمایش</button>
      </div></Card>
      <ErrorBox message={err} />
      {busy && <Loading />}
      {data && !busy && (<>
        <Note>شات و تعداد مورد انتظار تخمینی‌اند. تعداد مورد انتظار = شات × حفره‌های قالب (در صورت ثبت قالب).</Note>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="شروع کار" value={isoTime(data.work_start)} />
          <Stat label="پایان کار" value={isoTime(data.work_end)} />
          <Stat label="شات" value={fa(data.shots)} est />
          <Stat label="تعداد مورد انتظار" value={data.expected_pieces === null ? "نامشخص" : fa(data.expected_pieces)} est />
          <Stat label="کارکرد" value={hoursText(data.run_hours)} />
          <Stat label="تعویض قالب" value={hoursText(data.mold_change_hours)} />
          <Stat label="توقف" value={hoursText(data.stopped_hours)} />
          <Stat label="بدون داده" value={hoursText(data.no_data_hours)} />
        </div>
        <Card><h3 className="mb-2 text-[13px] font-extrabold">قالب‌ها در این بازه</h3>
          <Table head={["قالب", "از", "تا", "شات (تخمینی)", "مورد انتظار (تخمینی)"]}>
            {data.molds.map((m, i) => <tr key={i}><td>{m.mold?.name ?? "نامشخص"}</td><td>{isoTime(m.start)}</td><td>{isoTime(m.end)}</td><td>{fa(m.shots)}</td><td>{m.expected_pieces === null ? "—" : fa(m.expected_pieces)}</td></tr>)}
          </Table></Card>
        <Card><h3 className="mb-2 text-[13px] font-extrabold">تعویض قالب‌ها</h3>
          <Table head={["از قالب", "به قالب", "شروع", "پایان", "ساعت در بازه"]}>
            {data.mold_changes.map((c) => <tr key={c.id}><td>{c.from_mold?.name ?? "—"}</td><td>{c.to_mold.name}</td><td>{isoDateTime(c.started_at)}</td><td>{c.ongoing ? "در جریان" : isoDateTime(c.ended_at)}</td><td>{hoursText(c.hours_in_window)}</td></tr>)}
          </Table></Card>
        <Card><h3 className="mb-2 text-[13px] font-extrabold">بازه‌های کارکرد</h3>
          <Table head={["شروع", "پایان", "مدت (دقیقه)"]}>
            {data.segments.map((s, i) => <tr key={i}><td>{isoTime(s.start)}</td><td>{isoTime(s.end)}</td><td>{fa(s.minutes, 1)}</td></tr>)}
          </Table></Card>
      </>)}
    </div>
  );
}
