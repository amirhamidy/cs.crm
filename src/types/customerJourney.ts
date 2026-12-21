/** ساختار پاسخ GET /customers/api/v1/customers/{id}/journey/ */

export type JourneyResultStatus = "in_progress" | "completed" | "sold" | "cancelled";

export type JourneyStepState =
  | "done"
  | "current"
  | "pending"
  | "not_reached"
  | "skipped"
  | "reverted"
  | "transferred"
  | "cancelled"
  | "sold";

export type JourneyActionType = "advanced" | "reverted" | "transferred";

export interface JourneyIdName {
  id: number;
  name: string;
}

export interface JourneyPerson {
  id: number;
  full_name: string;
}

export interface JourneyAttachment {
  id: number;
  name: string;
  url: string;
  uploaded_by: string | null;
  created_at: string;
}

export type JourneyFileKind = "task_attachment" | "step_attachment" | "order_file" | "order_action_file";

/** A visible attachment in the journey's flat files list, newest first. */
export interface JourneyFile {
  id: string;
  kind: JourneyFileKind;
  kind_display: string;
  name: string;
  url: string;
  uploaded_by: string | null;
  uploaded_at: string | null;
  case_id: number;
  case_title: string;
  task_id: number | null;
  task_title: string | null;
  step_name: string | null;
  order_task_id: number | null;
}

export interface JourneyOrderAttachment {
  id: number;
  note: string | null;
  url: string | null;
  performed_by: string | null;
  created_at: string;
}

export interface JourneyStepAction {
  id: number;
  step_id: number;
  step_name: string;
  action: JourneyActionType;
  action_display: string;
  employees: string[] | JourneyPerson[];
  note: string | null;
  attachments: JourneyAttachment[];
  created_at: string;
}

export interface JourneyStepDeadline {
  step_id: number;
  step_name: string;
  started_at: string | null;
  deadline: string | null;
  is_overdue: boolean;
}

export interface JourneyRoadmapStep {
  step_id: number;
  name: string;
  order: number;
  state: JourneyStepState;
  state_display: string;
  deadline: JourneyStepDeadline | null;
  actions: JourneyStepAction[];
}

export interface JourneyRoadmapDepartment {
  department_id: number;
  department_name: string;
  is_current: boolean;
  steps: JourneyRoadmapStep[];
}

export interface JourneyTaskResult {
  is_finished: boolean;
  status: JourneyResultStatus;
  status_display: string;
  by: string | null;
  at: string | null;
  step_name: string | null;
}

export interface JourneyTask {
  id: number;
  title: string;
  description: string | null;
  status: string;
  status_display: string;
  active: boolean;
  department: JourneyIdName | null;
  current_step: JourneyIdName | null;
  assigned_employees: JourneyPerson[];
  created_by: string | null;
  created_at: string;
  completed_at: string | null;
  duration_seconds: number | null;
  result: JourneyTaskResult;
  roadmap: JourneyRoadmapDepartment[];
  /** شکل دقیق این چهار فیلد در راهنما مشخص نشده؛ با احتیاط نمایش داده می‌شوند. */
  step_logs?: unknown;
  step_durations?: unknown;
  deadlines?: unknown;
  counts?: unknown;
  attachments: JourneyAttachment[];
}

export interface JourneyOrderTask {
  id: number;
  title: string;
  status: string;
  status_display: string;
  warehouse: unknown;
  created_by: string | null;
  created_at: string;
  performed_by: string | null;
  items: unknown;
  total_amount: number | string | null;
  deadline: string | null;
  attachments: JourneyOrderAttachment[];
}

export interface JourneyCase {
  id: number;
  title: string;
  description: string | null;
  active: boolean;
  resources: Array<{ id: number; title: string }> | string[] | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  tasks: JourneyTask[];
  order_tasks: JourneyOrderTask[];
}

export interface JourneyCustomer {
  id: number;
  full_name: string;
  job_title: string | null;
  phone_number: string | null;
  company_name: string | null;
  address: string | null;
  description: string | null;
  source: string | null;
  case_resources: Array<{ id: number; title: string }>;
  status: 1 | 2;
  status_display: string;
  is_potential: boolean;
  became_active: { at: string; task_id: number | null; case_id: number | null } | null;
  created_by: string | null;
  created_at: string;
}

export interface JourneySummary {
  cases_count: number;
  hidden_cases_count: number;
  tasks_count: number;
  order_tasks_count: number;
  comments_count: number;
  files_count: number;
  tasks_by_status: Record<string, number> | Array<{ status: string; count: number; status_display?: string }>;
}

export interface JourneyScoreItem {
  id: number;
  score: number;
  reason: string | null;
  by: JourneyPerson | null;
  created_at: string;
}

export interface JourneyScores {
  count: number;
  average: number | null;
  latest: JourneyScoreItem | null;
  /** از قدیم به جدید */
  items: JourneyScoreItem[];
}

export type JourneyCommentType = "score_reason" | "step_note" | "order_note";

export interface JourneyComment {
  type: JourneyCommentType;
  type_display: string;
  by: string[];
  at: string;
  text: string;
  score?: number;
  case_id?: number;
  task_id?: number;
  step_name?: string;
  order_task_id?: number;
}

export type JourneyEventType =
  | "customer_created"
  | "customer_score"
  | "case_created"
  | "task_created"
  | "step_advanced"
  | "step_reverted"
  | "step_transferred"
  | "task_finished"
  | "order_task_created";

export interface JourneyEvent {
  at: string;
  type: JourneyEventType;
  title: string;
  by: string[];
  detail: string | null;
  note?: string | null;
  case_id?: number;
  task_id?: number;
  order_task_id?: number;
}

export interface CustomerJourney {
  generated_at: string;
  customer: JourneyCustomer;
  summary: JourneySummary;
  scores: JourneyScores;
  /** از جدید به قدیم */
  cases: JourneyCase[];
  files: JourneyFile[];
  comments: JourneyComment[];
  /** از قدیم به جدید */
  timeline: JourneyEvent[];
}
