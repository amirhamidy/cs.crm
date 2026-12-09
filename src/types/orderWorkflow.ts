export type WorkflowStage =
  | "marketing_review"
  | "coordination_intake"
  | "accounting_credit"
  | "warehouse"
  | "coordination_confirm"
  | "shipping"
  | "accounting_collection";

export type WorkflowStatus = "active" | "completed" | "cancelled";

export type WorkflowAction =
  | "approve"
  | "reject"
  | "ship"
  | "add_payment"
  | "close"
  | "sync";

export interface OrderWorkflowEvent {
  id: number;
  action: string;
  action_display: string;
  from_stage: WorkflowStage | "";
  from_stage_display: string;
  to_stage: WorkflowStage | "";
  to_stage_display: string;
  actor: number | null;
  actor_name: string;
  note: string;
  created_at: string;
}

export interface OrderPayment {
  id: number;
  amount: string;
  method: string;
  method_display: string;
  reference: string;
  paid_at: string | null;
  note: string;
  created_at: string;
}

export interface OrderWorkflowListItem {
  id: number;
  task: number;
  task_title: string;
  customer_order: number | null;
  customer_name: string | null;
  stage: WorkflowStage;
  stage_display: string;
  status: WorkflowStatus;
  status_display: string;
  department: string;
  receivable_amount: string;
  collected_amount: string;
  remaining_amount: string;
  available_actions: WorkflowAction[];
  mode?: "items" | "photo" | null;
  mode_display?: string | null;
  order_image?: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}

export interface OrderWorkflowSummary {
  id: number;
  task: number;
  task_title: string;
  customer_order: number | null;
  customer_name: string | null;
  stage: WorkflowStage;
  stage_display: string;
  receivable_amount: string;
  available_actions: WorkflowAction[];
}

export type WorkflowEvent = OrderWorkflowEvent;
export type WorkflowPayment = OrderPayment;

export interface OrderWorkflowDetail extends OrderWorkflowListItem {
  proforma_number: string;
  credit_note: string;
  credit_checked_at: string | null;
  shipped_at: string | null;
  tracking_code: string;
  shipping_note: string;
  cancel_reason: string;
  events: OrderWorkflowEvent[];
  payments: OrderPayment[];
  mode?: "items" | "photo" | null;
  mode_display?: string | null;
  order_image?: string | null;
}

export interface ApproveWorkflowPayload {
  note?: string;
  proforma_number?: string;
}

export interface RejectWorkflowPayload {
  reason: string;
}

export interface ShipWorkflowPayload {
  tracking_code?: string;
  shipping_note?: string;
  shipped_at?: string | null;
}

export interface PaymentWorkflowPayload {
  amount: number | string;
  method?: string;
  reference?: string;
  paid_at?: string | null;
  note?: string;
}

export interface CloseWorkflowPayload {
  note: string;
}
