import { isAxiosError } from "axios";
import axiosInstance from "@/lib/axiosInstance";
import type { CustomerJourney } from "@/types/customerJourney";

export type JourneyErrorKind = "unauthorized" | "forbidden" | "not_found" | "network" | "unknown";

export class JourneyError extends Error {
  kind: JourneyErrorKind;
  constructor(kind: JourneyErrorKind) {
    super(kind);
    this.kind = kind;
  }
}

const journeyUrl = (id: number) => `/customers/api/v1/customers/${id}/journey/`;

function toJourneyError(e: unknown): JourneyError {
  if (isAxiosError(e)) {
    const status = e.response?.status;
    if (status === 401) return new JourneyError("unauthorized");
    if (status === 403) return new JourneyError("forbidden");
    if (status === 404) return new JourneyError("not_found");
    if (!e.response) return new JourneyError("network");
  }
  return new JourneyError("unknown");
}

/** همه‌ی داده‌های صفحه‌ی گردش مشتری با یک درخواست؛ بدون کش تا همیشه تازه باشد. */
export const customerJourneyApi = {
  get: async (id: number, signal?: AbortSignal): Promise<CustomerJourney> => {
    try {
      const { data } = await axiosInstance.get<CustomerJourney>(journeyUrl(id), { signal });
      return data;
    } catch (e) {
      throw toJourneyError(e);
    }
  },
};
