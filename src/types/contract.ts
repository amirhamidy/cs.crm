export type ContractStatus = "draft" | "pending" | "signed" | "canceled";

export interface Contract {
  id: number;
  title: string;
  body: string;
  status: ContractStatus;
  department: number;
  department_name?: string;
  content_hash?: string;
  created_by?: number;
  created_by_username?: string;
  signatures?: any[];
  will_sign?: { id: number; full_name: string }[];
  signatures_count?: number;
  signed_count?: number;
  sent_at?: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ContractPayload {
  title: string;
  body: string;
  department: number;
}

export interface ContractListParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: ContractStatus | "";
}

export interface ContractSignature {
  id: number;
  contract?: number | { id: number };
  status?: string;
  is_signed?: boolean;
  signed_at?: string | null;
  signature?: string | null;
}
