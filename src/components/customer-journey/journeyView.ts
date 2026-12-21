import type {
  CustomerJourney as Response, JourneyTask as Task, JourneyCase as Case,
  JourneyFile, JourneyStepAction, JourneyRoadmapStep, JourneyComment as Comment,
} from "@/types/customerJourney";
import { fmtDateTime, personText, toTime } from "./journeyUtils";

export type { JourneyFile, JourneyPerson, JourneyTaskResult as JourneyResult } from "@/types/customerJourney";
export type JourneyStep = JourneyRoadmapStep & { id: number; department: string };
export type JourneyHistory = Omit<JourneyStepAction, "action" | "id"> & { id: string; action: string };
export type JourneyTask = Task & {
  case_id: number;
  case_title: string;
  path: { steps: JourneyStep[]; history: JourneyHistory[] };
  result: Task["result"] & { note?: string };
};
export type JourneyCase = Omit<Case, "tasks" | "resources"> & {
  tasks: JourneyTask[];
  resources: { id: number | string; title: string }[];
};
export type JourneyComment = Omit<Comment, "by"> & {
  id: string; by: string; created_at: string; task_title?: string; department_name?: string;
};
export type CustomerJourney = Omit<Response, "cases" | "comments"> & {
  cases: JourneyCase[];
  comments: JourneyComment[];
  roadmap: { task_id: number; title: string; case_title: string; department: Task["department"];
    current_step: Task["current_step"]; started_at: string; result: JourneyTask["result"]; steps: JourneyStep[] }[];
};

function taskView(task: Task, cs: Case): JourneyTask {
  const departments = task.roadmap ?? [];
  const current = departments.find(d => d.is_current) ?? departments.find(d => d.department_id === task.department?.id) ?? departments.at(-1);
  const steps = (current?.steps ?? []).map(step => ({ ...step, id: step.step_id, department: current?.department_name ?? "" }));
  const history: JourneyHistory[] = departments.flatMap(d => d.steps.flatMap(s =>
    (s.actions ?? []).map(a => ({ ...a, id: `${d.department_id}-${s.step_id}-${a.id}`, step_name: a.step_name || s.name }))));
  const result = task.result;
  const finished = result?.at ?? task.completed_at;
  if (result?.is_finished && finished && !history.some(a => a.action === result.status && a.created_at === finished)) {
    history.push({ id: "result", action: result.status, action_display: result.status_display, created_at: finished,
      employees: result.by ? [result.by] : [], step_id: task.current_step?.id ?? 0,
      step_name: result.step_name ?? "", note: null, attachments: [] });
  }
  history.sort((a, b) => toTime(b.created_at) - toTime(a.created_at));
  const note = result?.is_finished ? [result.by, result.step_name, finished && fmtDateTime(finished)].filter(Boolean).join(" · ") : undefined;
  return {
    ...task, case_id: cs.id, case_title: cs.title,
    department: task.department ?? (current ? { id: current.department_id, name: current.department_name } : null),
    path: { steps, history }, result: { ...result, note },
  };
}

/** Keep board columns local to the current department; the roadmap spans all departments. */
export function journeyView(data: Response): CustomerJourney {
  const cases = (data.cases ?? []).map(cs => ({
    ...cs, tasks: (cs.tasks ?? []).map(t => taskView(t, cs)), order_tasks: cs.order_tasks ?? [],
    resources: (cs.resources ?? []).map((r, i) => typeof r === "string" ? { id: `resource-${i}`, title: r } : r),
  }));
  const tasks = cases.flatMap(cs => cs.tasks);
  const taskMap = new Map(tasks.map(t => [t.id, t]));
  const orders = new Map(cases.flatMap(cs => cs.order_tasks.map(o => [o.id, o.title] as const)));
  const roadmap = tasks.map(t => ({
    task_id: t.id, title: t.title, case_title: t.case_title, department: t.department,
    current_step: t.current_step, started_at: t.created_at, result: t.result,
    steps: (t.roadmap ?? []).flatMap(d => d.steps.map(s => ({ ...s, id: s.step_id, department: d.department_name }))),
  })).sort((a, b) => toTime(a.started_at) - toTime(b.started_at));
  const comments = (data.comments ?? []).map((c, i) => {
    const task = c.task_id != null ? taskMap.get(c.task_id) : undefined;
    return { ...c, id: `${c.type}-${c.at}-${i}`, created_at: c.at, by: personText(c.by),
      task_title: c.order_task_id != null ? orders.get(c.order_task_id) : task?.title,
      department_name: task?.roadmap?.find(d => d.steps.some(s => s.name === c.step_name))?.department_name,
    };
  }).sort((a, b) => toTime(b.at) - toTime(a.at));
  // The API already scopes and sorts files; never merge nested attachments into this list.
  const files = (data.files ?? []).filter((f: JourneyFile) => f.url?.trim());
  return { ...data, cases, roadmap, comments, files };
}
