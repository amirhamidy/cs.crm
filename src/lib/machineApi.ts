import axiosInstance from "@/lib/axiosInstance";
import { toJalali, toPersianDigits, pad2 } from "@/lib/jalali";

const P = "/production/api/v1";

export type GroupBy = "day" | "week" | "month" | "year";
export interface MachineRef { id: number; name: string; code: string }
export interface MoldInfo { id: number; name: string; code: string; cavities: number }
export interface Segment { start: string; end: string; minutes: number }
export interface DeviceRow {
  device_id: number; machine: MachineRef | null; messages: number; cycles: number;
  run_hours: number; off_hours: number; no_data_hours: number; mold_change_hours?: number;
  run_seconds: number; off_seconds: number; no_data_seconds: number; segments?: Segment[];
}
export interface Period { key: string; label: string; date_from: string; date_to: string; devices: DeviceRow[] }
export interface Total {
  device_id: number; machine: MachineRef | null; messages: number; cycles: number;
  run_hours: number; off_hours: number; no_data_hours: number; mold_change_hours?: number;
  first_message: string | null; last_message: string | null;
}
export interface MachineReport {
  group_by: GroupBy; date_from: string; date_to: string; timezone: string; gap_seconds: number;
  periods: Period[]; totals: Total[];
}
export interface MoldChange {
  id: number; machine: number; machine_name: string; machine_code: string;
  from_mold: number | null; from_mold_name: string | null;
  to_mold: number; to_mold_name: string; to_mold_code: string;
  started_at: string; ended_at: string | null; ongoing: boolean; duration_minutes: number | null;
  employee: number | null; employee_name: string | null; note: string;
}
export interface CurrentMold {
  machine: MachineRef; state: "mounted" | "changing" | "unknown";
  mold: MoldInfo | null; changing_to: MoldInfo | null; since: string | null;
}
export interface Mold extends MoldInfo { product: number | null; product_name?: string | null; is_active: boolean }
export interface MachineActivity {
  machine: MachineRef | null; device_id: number; window: { start: string; end: string };
  work_start: string | null; work_end: string | null; shots: number; expected_pieces: number | null;
  run_hours: number; mold_change_hours: number; stopped_hours: number; off_hours: number; no_data_hours: number;
  segments: Segment[];
  molds: { mold: MoldInfo | null; start: string; end: string; shots: number; expected_pieces: number | null }[];
  mold_changes: { id: number; from_mold: MoldInfo | null; to_mold: MoldInfo; started_at: string; ended_at: string | null; ongoing: boolean; hours_in_window: number }[];
}
export interface LogCheckRow {
  log_id: number; date: string; machine: MachineRef | null; employee_name: string; product_name: string;
  start_time: string | null; end_time: string | null; hours_worked: number | null;
  produced_qty: number; waste_qty: number; entered_total: number;
  device: (Omit<MachineActivity, "machine" | "window" | "segments" | "off_hours" | "no_data_hours" | "mold_changes"> & { off_hours?: number }) | null;
  reason: "device_not_linked" | "no_times" | null;
  difference_vs_expected: number | null; hours_difference: number | null;
}
export interface DeviceStatus {
  days: number;
  linked: { id: number; machine: MachineRef; device_id: number; last_message: string | null; messages: number }[];
  machines_without_device: MachineRef[];
  device_ids_without_machine: { device_id: number; last_message: string | null; messages: number }[];
}

export function unwrap<T>(d: unknown): T[] {
  if (Array.isArray(d)) return d as T[];
  const r = (d as { results?: T[] } | null)?.results;
  return Array.isArray(r) ? r : [];
}

export function errMsg(e: unknown, fallback = "خطا در ارتباط با سرور"): string {
  const r = (e as { response?: { status?: number; data?: unknown } })?.response;
  if (r?.status === 403) return "دسترسی به بخش تولید ندارید";
  const d = r?.data as Record<string, unknown> | string | undefined;
  if (typeof d === "string") return d.length < 300 ? d : fallback;
  if (d && typeof d === "object") {
    if (typeof d.detail === "string") return d.detail;
    const parts = Object.entries(d).map(([k, v]) => `${k === "non_field_errors" ? "" : k + ": "}${Array.isArray(v) ? v.join("، ") : String(v)}`);
    if (parts.length) return parts.join(" | ");
  }
  return fallback;
}

export type ReportQuery = {
  group_by?: GroupBy; device_id?: number; gap?: number; include_segments?: boolean;
  year?: number; month?: number; date_from?: string; date_to?: string;
};
const clean = (q: object) =>
  Object.fromEntries(Object.entries(q).filter(([, v]) => v !== undefined && v !== "" && v !== null));

export const getMachineReport = (q: ReportQuery) =>
  axiosInstance.get<MachineReport>(`${P}/machine-log/report/`, { params: clean(q) }).then((r) => r.data);

export async function downloadMachineReportCsv(q: ReportQuery) {
  const r = await axiosInstance.get(`${P}/machine-log/report/`, { params: clean({ ...q, export: "csv" }), responseType: "blob" });
  const url = URL.createObjectURL(r.data as Blob);
  const a = document.createElement("a");
  a.href = url; a.download = "machine_report.csv"; a.click();
  URL.revokeObjectURL(url);
}

export const getActivity = (q: { machine_id?: number; device_id?: number; date?: string; start?: string; end?: string; gap?: number }) =>
  axiosInstance.get<MachineActivity>(`${P}/machine-log/activity/`, { params: clean(q) }).then((r) => r.data);

export const getLogCheck = (q: { date_from: string; date_to: string; machine_id?: number; employee_id?: number }) =>
  axiosInstance.get(`${P}/machine-log/log-check/`, { params: clean(q) }).then((r) => unwrap<LogCheckRow>(r.data));

export const getDeviceStatus = (days = 7) =>
  axiosInstance.get<DeviceStatus>(`${P}/machine-device/status/`, { params: { days } }).then((r) => r.data);
export const linkDevice = (machine: number, device_id: number) =>
  axiosInstance.post(`${P}/machine-device/`, { machine, device_id }).then((r) => r.data);
export const unlinkDevice = (id: number) => axiosInstance.delete(`${P}/machine-device/${id}/`);

export const listMolds = (params: Record<string, unknown> = {}) =>
  axiosInstance.get(`${P}/mold/`, { params: { page_size: 100, ...clean(params) } }).then((r) => unwrap<Mold>(r.data));
export const saveMold = (id: number | null, body: Partial<Mold>) =>
  id ? axiosInstance.patch(`${P}/mold/${id}/`, body) : axiosInstance.post(`${P}/mold/`, body);
export const deleteMold = (id: number) => axiosInstance.delete(`${P}/mold/${id}/`);

export const listMoldChanges = (params: Record<string, unknown> = {}) =>
  axiosInstance.get(`${P}/mold-change/`, { params: { page_size: 100, ...clean(params) } }).then((r) => unwrap<MoldChange>(r.data));
export const createMoldChange = (body: { machine: number; to_mold: number; started_at: string; ended_at?: string | null; note?: string }) =>
  axiosInstance.post(`${P}/mold-change/`, body).then((r) => r.data);
export const patchMoldChange = (id: number, body: Partial<{ started_at: string; ended_at: string | null; note: string }>) =>
  axiosInstance.patch(`${P}/mold-change/${id}/`, body).then((r) => r.data);
export const deleteMoldChange = (id: number) => axiosInstance.delete(`${P}/mold-change/${id}/`);
export const getCurrentMolds = (is_active?: boolean) =>
  axiosInstance.get(`${P}/mold-change/current/`, { params: clean({ is_active }) }).then((r) => unwrap<CurrentMold>(r.data));

export const listMachines = () =>
  axiosInstance.get(`${P}/machine/`, { params: { page_size: 100 } }).then((r) => unwrap<MachineRef & { is_active?: boolean }>(r.data));

/* ---------- time helpers (Tehran) ---------- */
export const fa = (v: number | string | null | undefined, digits = 0) =>
  v === null || v === undefined || v === "" ? "—"
    : toPersianDigits(Number(v).toLocaleString("en-US", { maximumFractionDigits: digits }));

export function isoToJalaliDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  if (!y) return "—";
  const [jy, jm, jd] = toJalali(y, m, d);
  return toPersianDigits(`${jy}/${pad2(jm)}/${pad2(jd)}`);
}
/** ISO با offset → HH:mm به وقت تهران (بدون تغییر منطقه: رقم‌های خود رشته) */
export const isoTime = (iso: string | null | undefined) => (iso ? toPersianDigits(iso.slice(11, 16)) : "—");
export const isoDateTime = (iso: string | null | undefined) =>
  iso ? `${isoToJalaliDate(iso)} ${isoTime(iso)}` : "—";
export const hoursText = (h: number | null | undefined) => {
  if (h === null || h === undefined) return "—";
  const m = Math.round(h * 60);
  const hh = Math.floor(m / 60), mm = m % 60;
  return toPersianDigits(hh ? (mm ? `${hh}:${pad2(mm)} ساعت` : `${hh} ساعت`) : `${mm} دقیقه`);
};
/** مقدار datetime-local (به وقت تهران) → ISO با offset */
export const localToIso = (v: string) => (v ? `${v.length === 16 ? v + ":00" : v}+03:30` : "");
export const nowLocal = () => {
  const t = new Date(Date.now() + (3.5 * 60 + new Date().getTimezoneOffset()) * 60000);
  return `${t.getFullYear()}-${pad2(t.getMonth() + 1)}-${pad2(t.getDate())}T${pad2(t.getHours())}:${pad2(t.getMinutes())}`;
};
export const isoToLocal = (iso: string | null) => (iso ? iso.slice(0, 16) : "");
