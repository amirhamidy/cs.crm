import { TaskEmployeeRef } from "@/types/task";

export interface UserTask {
  order_workflow_id?: number | null;
  order_workflow_stage?: import("@/types/orderWorkflow").WorkflowStage | null;
  order_workflow_stage_display?: string | null;
  id: number;
  title: string;
  description?: string;
  case: number | null;
  department: number;
  department_name?: string;
  department_is_management?: boolean;
  current_step: number;
  current_step_name?: string;
  assigned_employee?:
    | number
    | number[]
    | TaskEmployeeRef
    | TaskEmployeeRef[]
    | null;
  status: "in_progress" | "completed" | "sold" | "cancelled" | string;
  created_at?: string;
  completed_at?: string;
  updated_at?: string;
  attachments: unknown[];
  comments?: import("@/types/task").TaskComment[];
  comments_count?: number;
}

export interface UserStage {
  id: number;
  name: string;
  order: number;
  color?: string;
}

export interface UserDepartment {
  id: number;
  name: string;
  accent?: string;
  stages: UserStage[];
}

export interface EmployeeAPIItem {
  id: number;
  full_name: string;
  username: string;
  created_at?: string;
  updated_at?: string;
}

export interface DepartmentAPIItem {
  id: number;
  name: string;
  order: number;
  is_management?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface DepartmentEmployeeAPIItem {
  id: number;
  employee: number;
  employee_name: string;
  department: number;
  department_name: string;
  created_at?: string;
  updated_at?: string;
}
