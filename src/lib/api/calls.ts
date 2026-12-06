import axiosInstance from "@/lib/axiosInstance";
import type { Paginated } from "@/types/pagination";
import type { CallFilterParams, CallLog, CallSummary } from "@/types/calls";

function cleanParams(params: CallFilterParams): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "") {
      out[key] = String(val);
    }
  }
  return out;
}

export const callsApi = {
  async list(params: CallFilterParams = {}, team = false): Promise<Paginated<CallLog>> {
    const base = team ? "team/calls/" : "calls/";
    const { data } = await axiosInstance.get<Paginated<CallLog>>(
      `/calls/api/v1/${base}`,
      { params: cleanParams(params) },
    );
    return data;
  },

  async summary(params: CallFilterParams = {}, team = false): Promise<CallSummary> {
    const base = team ? "team/summary/" : "summary/";
    const { data } = await axiosInstance.get<CallSummary>(
      `/calls/api/v1/${base}`,
      { params: cleanParams(params) },
    );
    return data;
  },

  async downloadExcel(params: CallFilterParams = {}, team = false): Promise<void> {
    const base = team ? "team/export/" : "export/";
    const cleaned = cleanParams(params);
    // page & page_size are not needed for export
    delete cleaned.page;
    delete cleaned.page_size;

    const response = await axiosInstance.get<Blob>(`/calls/api/v1/${base}`, {
      params: cleaned,
      responseType: "blob",
    });

    const url = URL.createObjectURL(response.data);
    const a = document.createElement("a");
    a.href = url;
    a.download = `calls-${cleaned.date ?? cleaned.date_from ?? "today"}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
