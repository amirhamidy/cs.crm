"use client";
import { useCallback, useEffect, useState } from "react";
import { ErrorBox } from "@/components/ui/States";
import {
  createMoldChange, deleteMoldChange, deleteMold, errMsg, fa, getCurrentMolds, isoDateTime, isoToLocal, listMachines, listMoldChanges, listMolds,
  localToIso, nowLocal, patchMoldChange, saveMold, type CurrentMold, type MachineRef, type Mold, type MoldChange,
} from "@/lib/machineApi";
import { BTN, BTN2, Card, Field, INPUT, Loading, Table, SelectField, DateTimeField } from "./ui";

const STATE = { mounted: "نصب‌شده", changing: "در حال تعویض", unknown: "نامشخص" } as const;

export default function MoldsView() {
  const [cur, setCur] = useState<CurrentMold[] | null>(null);
  const [molds, setMolds] = useState<Mold[]>([]);
  const [changes, setChanges] = useState<MoldChange[]>([]);
  const [machines, setMachines] = useState<MachineRef[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [m, setM] = useState({ id: 0, name: "", code: "", cavities: "1" });
  const [c, setC] = useState({ machine: "", to_mold: "", started_at: nowLocal(), ended_at: "", note: "" });

  const load = useCallback(async () => {
    try {
      const [a, b, d, e] = await Promise.all([getCurrentMolds(), listMolds(), listMoldChanges(), listMachines()]);
      setCur(a); setMolds(b); setChanges(d); setMachines(e); setErr(null);
    } catch (x) { setErr(errMsg(x)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const run = async (fn: () => Promise<unknown>) => { try { await fn(); await load(); setErr(null); } catch (x) { setErr(errMsg(x)); } };

  const submitMold = () => {
    const cav = Number(m.cavities);
    if (!m.name.trim() || !m.code.trim() || !Number.isInteger(cav) || cav < 1) return setErr("نام، کد و تعداد حفره (عدد صحیح ≥ ۱) الزامی است");
    run(async () => { await saveMold(m.id || null, { name: m.name.trim(), code: m.code.trim(), cavities: cav }); setM({ id: 0, name: "", code: "", cavities: "1" }); });
  };
  const submitChange = () => {
    if (!c.machine || !c.to_mold || !c.started_at) return setErr("ماشین، قالب جدید و زمان شروع الزامی است");
    if (c.ended_at && c.ended_at < c.started_at) return setErr("پایان باید بعد از شروع باشد");
    run(async () => {
      await createMoldChange({ machine: Number(c.machine), to_mold: Number(c.to_mold), started_at: localToIso(c.started_at), ended_at: c.ended_at ? localToIso(c.ended_at) : null, note: c.note });
      setC({ machine: "", to_mold: "", started_at: nowLocal(), ended_at: "", note: "" });
    });
  };
  const finish = (x: MoldChange) => run(() => patchMoldChange(x.id, { ended_at: localToIso(nowLocal()) }));
  const del = (x: Mold) => {
    if (!confirm("قالب حذف شود؟")) return;
    run(async () => {
      try { await deleteMold(x.id); } catch (e) {
        const st = (e as { response?: { status?: number } }).response?.status;
        if (st && st >= 400 && st < 500 && confirm("این قالب در تعویض‌ها استفاده شده و حذف نمی‌شود. غیرفعال شود؟")) await saveMold(x.id, { is_active: false });
        else throw e;
      }
    });
  };

  return (
    <div className="space-y-3">
      <ErrorBox message={err} />
      <Card><h3 className="mb-2 text-[13px] font-extrabold">قالب فعلی هر ماشین</h3>
        {!cur ? <Loading /> : <Table head={["ماشین", "وضعیت", "قالب", "در حال تعویض به", "از"]}>
          {cur.map((r) => <tr key={r.machine.id}><td>{r.machine.name}</td><td>{STATE[r.state]}</td><td>{r.mold?.name ?? "—"}</td><td>{r.changing_to?.name ?? "—"}</td><td>{isoDateTime(r.since)}</td></tr>)}
        </Table>}</Card>

      <Card><h3 className="mb-2 text-[13px] font-extrabold">ثبت تعویض قالب</h3>
        <div className="flex flex-wrap items-end gap-3">
          <SelectField label="ماشین" options={machines.map((x) => ({ id: x.id, label: x.name }))} value={c.machine} onChange={(v) => setC({ ...c, machine: v })} />
          <SelectField label="قالب جدید" options={molds.filter((x) => x.is_active).map((x) => ({ id: x.id, label: `${x.name} (${x.code})` }))} value={c.to_mold} onChange={(v) => setC({ ...c, to_mold: v })} />
          <DateTimeField label="شروع (وقت تهران)" value={c.started_at} onChange={(v) => setC({ ...c, started_at: v })} />
          <DateTimeField label="پایان (خالی = در جریان)" value={c.ended_at} onChange={(v) => setC({ ...c, ended_at: v })} />
          <Field label="یادداشت"><input className={`${INPUT} w-48`} value={c.note} onChange={(e) => setC({ ...c, note: e.target.value })} /></Field>
          <button className={BTN} onClick={submitChange}>ثبت</button>
        </div></Card>

      <Card><h3 className="mb-2 text-[13px] font-extrabold">سابقه تعویض‌ها</h3>
        <Table head={["ماشین", "از", "به", "شروع", "پایان", "مدت (دقیقه)", "یادداشت", ""]}>
          {changes.map((x) => <tr key={x.id}><td>{x.machine_name}</td><td>{x.from_mold_name ?? "—"}</td><td>{x.to_mold_name}</td><td>{isoDateTime(x.started_at)}</td>
            <td>{x.ongoing ? <span className="text-amber-600">در جریان</span> : isoDateTime(x.ended_at)}</td><td>{x.duration_minutes === null ? "—" : fa(x.duration_minutes)}</td><td>{x.note}</td>
            <td className="space-x-2 space-x-reverse">{x.ongoing && <button className="text-emerald-600" onClick={() => finish(x)}>پایان همین الان</button>}
              <button className="text-rose-500" onClick={() => confirm("حذف شود؟") && run(() => deleteMoldChange(x.id))}>حذف</button></td></tr>)}
        </Table></Card>

      <Card><h3 className="mb-2 text-[13px] font-extrabold">قالب‌ها</h3>
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <Field label="نام"><input className={INPUT} value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} /></Field>
          <Field label="کد"><input className={`${INPUT} w-28`} value={m.code} onChange={(e) => setM({ ...m, code: e.target.value })} /></Field>
          <Field label="تعداد حفره"><input className={`${INPUT} w-24`} inputMode="numeric" value={m.cavities} onChange={(e) => setM({ ...m, cavities: e.target.value.replace(/\D/g, "") })} /></Field>
          <button className={BTN} onClick={submitMold}>{m.id ? "ذخیره" : "افزودن"}</button>
          {m.id > 0 && <button className={BTN2} onClick={() => setM({ id: 0, name: "", code: "", cavities: "1" })}>انصراف</button>}
        </div>
        <Table head={["نام", "کد", "حفره", "وضعیت", ""]}>
          {molds.map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.code}</td><td>{fa(x.cavities)}</td><td>{x.is_active ? "فعال" : "غیرفعال"}</td>
            <td className="space-x-2 space-x-reverse"><button className="text-indigo-500" onClick={() => setM({ id: x.id, name: x.name, code: x.code, cavities: String(x.cavities) })}>ویرایش</button>
              <button className="text-gray-500" onClick={() => run(() => saveMold(x.id, { is_active: !x.is_active }))}>{x.is_active ? "غیرفعال" : "فعال"}</button>
              <button className="text-rose-500" onClick={() => del(x)}>حذف</button></td></tr>)}
        </Table></Card>
    </div>
  );
}
