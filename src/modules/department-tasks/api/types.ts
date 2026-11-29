import type { TaskEmployeeRef } from "@/types/task";

export type TaskRelationId = string | number;

export interface TaskRelationObject {
  id: TaskRelationId;
}

export interface TaskCaseObject {
  id?: TaskRelationId;
  title?: string | null;
  name?: string | null;
}

export type TaskRelation = TaskRelationId | TaskRelationObject;

export type TaskAssignee =
  | TaskRelation
  | TaskEmployeeRef
  | Array<TaskRelation | TaskEmployeeRef>;

export interface Task {
  id: string | number;
  title?: string | null;
  name?: string | null;
  description?: string | null;
  status?: string | null;
  priority?: string | null;
  department?: TaskRelation | null;
  department_name?: string | null;
  current_step?: TaskRelation | null;
  current_step_name?: string | null;
  due_date?: string | null;
  deadline?: string | null;
  started_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  case?: TaskRelationId | TaskCaseObject | null;
  case_name?: string | null;
  attachments?: unknown[];
  files?: unknown[];
  assigned_employee?: TaskAssignee | null;
  [key: string]: unknown;
}
