export type CallType = "incoming" | "outgoing" | "missed" | "rejected" | "other";

export interface CallLog {
  id: number;
  user: number;
  employee_name: string;
  phone_number: string;  
  contact_name: string;
  call_type: CallType;
  call_type_label: string;
  started_at: string;  
  duration: number;  
  customer: number | null;
  customer_name: string | null;
  customer_company: string | null;
}

export interface CallMetrics {
  total: number;
  outgoing: number;
  incoming: number;
  missed: number;
  rejected: number;
  talk_seconds: number;
  unique_numbers: number;
  first_call: string | null;
  last_call: string | null;
}

export interface CallEmployeeSummary extends CallMetrics {
  user_id: number;
  name: string;
}

export interface CallSummary {
  date_from: string;
  date_to: string;
  totals: CallMetrics;
  employees: CallEmployeeSummary[];
}

export interface CallFilterParams {
  date?: string;
  date_from?: string;
  date_to?: string;
  call_type?: string;
  customer?: string | number;
  matched?: "0" | "1" | "";
  search?: string;
  user?: string | number;
  page?: number;
  page_size?: number;
}
