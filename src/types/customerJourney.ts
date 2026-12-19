export interface JourneyPerson { id?: number; full_name?: string }
export interface JourneyStep { id?: number; name?: string; order?: number; state?: "done" | "current" | "final" | "upcoming" | string }
export interface JourneyHistory {
  id?: number; action?: string; action_display?: string; type?: string; note?: string;
  description?: string; created_at?: string; by?: JourneyPerson[] | JourneyPerson | string;
  employee?: JourneyPerson; step?: { id?: number; name?: string }; step_name?: string;
}
export interface JourneyResult {
  status?: string; status_display?: string; is_final?: boolean; finished_at?: string;
  final_action?: string; final_action_display?: string; note?: string; by?: JourneyPerson[];
}
export interface JourneyTask {
  id: number; title: string; description?: string; case_id?: number; case_title?: string;
  status?: string; status_display?: string; active?: boolean;
  department?: { id?: number; name?: string }; current_step?: { id?: number; name?: string };
  assigned_employees?: JourneyPerson[]; created_by?: string; created_at?: string; completed_at?: string;
  result?: JourneyResult; path?: { steps?: JourneyStep[]; history?: JourneyHistory[] }; attachments_count?: number;
}
export interface JourneyCase {
  id: number; title: string; description?: string; active?: boolean; resources?: { id?: number; title?: string }[];
  created_by?: string; created_at?: string; updated_at?: string; tasks_count?: number; tasks?: JourneyTask[];
}
export interface JourneyScore { id: number; score?: number; reason?: string; by?: JourneyPerson; created_at?: string }
export interface JourneyComment {
  id: number; text?: string; by?: JourneyPerson | string; created_at?: string; task_id?: number;
  task_title?: string; case_id?: number; department_name?: string; step_name?: string;
}
export interface JourneyFile {
  id: number; name?: string; extension?: string; size?: number; is_image?: boolean; download_url?: string;
  uploaded_by?: JourneyPerson | string; created_at?: string; task_id?: number; task_title?: string;
  case_id?: number; step_name?: string; origin?: "task" | "step_log" | string;
}
export interface CustomerJourney {
  generated_at?: string;
  customer?: {
    id?: number; full_name?: string; job_title?: string; phone_number?: string; company_name?: string;
    address?: string; description?: string; created_by?: string | number | JourneyPerson; created_at?: string; updated_at?: string;
  };
  classification?: { source?: string; status?: number; status_display?: string; is_potential?: boolean };
  scores?: { count?: number; average?: number | null; items?: JourneyScore[] };
  cases?: JourneyCase[];
  roadmap?: { task_id: number; title?: string; case_id?: number; case_title?: string; department?: { name?: string } | string;
    current_step?: { name?: string } | string; started_at?: string; result?: JourneyResult; steps?: JourneyStep[] }[];
  comments?: JourneyComment[];
  files?: JourneyFile[];
  summary?: { cases?: number; active_cases?: number; tasks?: number; tasks_by_status?: Record<string, number>;
    scores_count?: number; average_score?: number; comments?: number; files?: number };
}
