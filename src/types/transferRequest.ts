export type TransferRequestStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface TransferRequest {
  id: number;
  task: number;
  task_title: string;
  status: TransferRequestStatus;
  status_display: string;
  from_department: number | null;
  from_department_name: string | null;
  to_department: number | null;
  to_department_name: string | null;
  requested_by: number | null;
  requested_by_name: string | null;
  note: string;
  created_at: string;
  decided_by: number | null;
  decided_by_name: string | null;
  decided_at: string | null;
  decision_note: string;
}

export interface ApproveTransferPayload {
  department?: number;
  note?: string;
}

export interface RejectTransferPayload {
  note: string;
}
