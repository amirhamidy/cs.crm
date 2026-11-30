import { registerDepartmentExtension } from "@/modules/departments";
import StageTasksSlot, { stageHasTasks } from "./ui/StageTasksSlot";
import ActiveTasksCount from "./ui/ActiveTasksCount";

/** Import this file once (generator will do it when the module is enabled). */
registerDepartmentExtension({ StageSlot: StageTasksSlot, HeaderExtra: ActiveTasksCount, stageHasTasks });
