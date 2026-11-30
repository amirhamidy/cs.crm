import { useSyncExternalStore, type ComponentType } from "react";
import type { Department, Stage } from "./api/types";

/**
 * Extension slot of the departments module.
 * Other modules (e.g. department-tasks) register here; departments never imports them.
 * Empty by default: locks depend only on employees and stages.
 */
export interface DepartmentExtension {
    StageSlot?: ComponentType<{ part: "badge" | "summary" | "body"; stage: Stage }>;
    HeaderExtra?: ComponentType<{ department: Department }>;
    stageHasTasks?: (stage: Stage) => boolean;
}

let current: DepartmentExtension = {};
const listeners = new Set<() => void>();

export function registerDepartmentExtension(ext: DepartmentExtension) {
    current = { ...current, ...ext };
    listeners.forEach((l) => l());
}

export function useDepartmentExtension(): DepartmentExtension {
    return useSyncExternalStore(
        (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
        () => current,
        () => current,
    );
}
