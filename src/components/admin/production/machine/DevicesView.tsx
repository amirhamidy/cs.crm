"use client";
import { useCallback, useEffect, useState } from "react";
import { ErrorBox } from "@/components/ui/States";
import { errMsg, fa, getDeviceStatus, isoDateTime, linkDevice, listMachines, unlinkDevice, type DeviceStatus, type MachineRef } from "@/lib/machineApi";
import { BTN, BTN2, Card, Field, INPUT, Loading, Table, SelectField } from "./ui";

export default function DevicesView() {
  const [st, setSt] = useState<DeviceStatus | null>(null);
  const [machines, setMachines] = useState<MachineRef[]>([]);
  const [machine, setMachine] = useState(""); const [dev, setDev] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    try { setSt(await getDeviceStatus(7)); setMachines(await listMachines()); setErr(null); } catch (e) { setErr(errMsg(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const link = async (m = machine, d = dev) => {
    if (!m || !d) return setErr("ماشین و شناسه دستگاه را وارد کنید");
    try { await linkDevice(Number(m), Number(d)); setDev(""); setMachine(""); await load(); } catch (e) { setErr(errMsg(e)); }
  };
  const unlink = async (id: number) => {
    if (!confirm("اتصال حذف شود؟")) return;
    try { await unlinkDevice(id); await load(); } catch (e) { setErr(errMsg(e)); }
  };
  return (
    <div className="space-y-3">
      <ErrorBox message={err} />
      <Card><div className="flex flex-wrap items-end gap-3">
        <SelectField label="ماشین" options={machines.map((m) => ({ id: m.id, label: m.name }))} value={machine} onChange={setMachine} />
        <Field label="شناسه دستگاه"><input className={`${INPUT} w-32`} inputMode="numeric" value={dev} onChange={(e) => setDev(e.target.value.replace(/\D/g, ""))} /></Field>
        <button className={BTN} onClick={() => link()}>اتصال</button>
      </div></Card>
      {!st ? <Loading /> : (<>
        <Card><h3 className="mb-2 text-[13px] font-extrabold">دستگاه‌های متصل (۷ روز اخیر)</h3>
          <Table head={["ماشین", "دستگاه", "آخرین پیام", "پیام‌ها", ""]}>
            {st.linked.map((l) => <tr key={l.id}><td>{l.machine.name}</td><td>{fa(l.device_id)}</td><td>{isoDateTime(l.last_message)}</td><td>{fa(l.messages)}</td>
              <td><button className="text-rose-500" onClick={() => unlink(l.id)}>حذف اتصال</button></td></tr>)}
          </Table></Card>
        <Card><h3 className="mb-2 text-[13px] font-extrabold">ماشین‌های بدون دستگاه</h3>
          <div className="flex flex-wrap gap-2">{st.machines_without_device.map((m) => <span key={m.id} className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-bold dark:bg-white/10">{m.name}</span>)}
            {st.machines_without_device.length === 0 && <span className="text-[11px] text-gray-400">ندارد</span>}</div></Card>
        <Card><h3 className="mb-2 text-[13px] font-extrabold">دستگاه‌های پیام‌دهنده بدون ماشین</h3>
          <Table head={["دستگاه", "آخرین پیام", "پیام‌ها", "اتصال سریع"]}>
            {st.device_ids_without_machine.map((d) => <tr key={d.device_id}><td>{fa(d.device_id)}</td><td>{isoDateTime(d.last_message)}</td><td>{fa(d.messages)}</td>
              <td><button className={BTN2} onClick={() => { if (!machine) setErr("ابتدا ماشین را در بالا انتخاب کنید"); else link(machine, String(d.device_id)); }}>اتصال به ماشین انتخاب‌شده</button></td></tr>)}
          </Table></Card>
      </>)}
    </div>
  );
}
