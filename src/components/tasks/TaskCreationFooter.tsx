import CreatedAtFooter from "@/components/ui/CreatedAtFooter";

const text = (value: unknown) => typeof value === "string" ? value.trim() : "";
export default function TaskCreationFooter({ task }: { task: unknown }) {
  if (!task || typeof task !== "object") return null;
  const row = task as Record<string, unknown>;
  return <CreatedAtFooter value={text(row.task_created_at) || text(row.created_at)} />;
}
