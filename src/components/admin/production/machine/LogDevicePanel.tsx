"use client";
import { useEffect, useState } from "react";
import { getActivity, errMsg, fa, hoursText, isoTime, type MachineActivity } from "@/lib/machineApi";

function addDay(d: string) {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

/** Device shots / expected pieces for the log form's machine + time range (estimates). */
export default function LogDevicePanel({
  machineId, date, startTime, endTime, produced, waste,
}: {
  machineId: number | null; date: string; startTime: string; endTime: string; produced: string; waste: string;
}) {
  const [data, setData] = useState<MachineActivity | null>(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setData(null); setErr("");
    if (!machineId || !date || !startTime || !endTime) return;
    const endDate = endTime <= startTime ? addDay(date) : date;
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      getActivity({ machine_id: machineId, start: `${date}T${startTime}`, end: `${endDate}T${endTime}` })
        .then((r) => alive && setData(r))
        .catch((e) => alive && setErr(errMsg(e, "داده‌ی دستگاه در دسترس نیست")))
        .finally(() => alive && setLoading(false));
    }, 400);
    return () => { alive = false; clearTimeout(t); };
  }, [machineId, date, startTime, endTime]);

  if (!machineId || !startTime || !endTime) return null;
  const box = "rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3 text-[11.5px] font-semibold text-gray-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-gray-200";
  if (loading) return <div className={box}>در حال دریافت داده‌ی دستگاه…</div>;
  if (err) return <div className={box}>{err}</div>;
  if (!data) return null;

  const exp = data.expected_pieces;
  const entered = Number(produced || 0) + Number(waste || 0);
  const remain = exp == null ? null : exp - entered;
  const warn = remain != null && produced !== "" && remain !== 0;

  return (
    <div className={`${box} space-y-2`}>
      <div className="flex items-center gap-2 font-extrabold text-indigo-600">
        داده‌ی دستگاه در این بازه
        <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[9.5px] text-amber-600">تخمینی</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>شات: <b>{fa(data.shots)}</b></div>
        <div>قطعه‌ی مورد انتظار: <b>{exp == null ? "نامشخص" : fa(exp)}</b></div>
        <div>شروع کار: <b>{isoTime(data.work_start)}</b></div>
        <div>پایان کار: <b>{isoTime(data.work_end)}</b></div>
        <div>ساعت کار: <b>{hoursText(data.run_hours)}</b></div>
        <div>تعویض قالب: <b>{hoursText(data.mold_change_hours)}</b></div>
      </div>
      {data.molds.length > 0 && (
        <ul className="space-y-0.5 text-[10.5px] text-gray-500">
          {data.molds.map((m, i) => (
            <li key={i}>
              {m.mold ? `${m.mold.name} (${fa(m.mold.cavities)} حفره)` : "قالب نامشخص"} — {isoTime(m.start)} تا {isoTime(m.end)} — شات {fa(m.shots)}
            </li>
          ))}
        </ul>
      )}
      {exp != null && produced !== "" && (
        <div className={warn ? "font-extrabold text-amber-600" : "font-extrabold text-emerald-600"}>
          باقی‌مانده = مورد انتظار − سالم − ضایعات: {fa(remain!)}
          {warn && " — جمع واردشده با مقدار مورد انتظار تفاوت دارد (فقط هشدار است)"}
        </div>
      )}
    </div>
  );
}
