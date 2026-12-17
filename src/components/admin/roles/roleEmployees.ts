import type { ApiEmployee, ApiUser } from "@/types/users";
import type { RoleUserBrief } from "@/types/roles";

export interface RoleEmployee {
  employeeId: number;
  userId: number | null;
  name: string;
  username: string;
}

function idOf(value: unknown): number | null {
  if (typeof value === "object" && value && "id" in value) value = value.id;
  if (typeof value !== "number" && typeof value !== "string") return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function memberIds(members: RoleUserBrief[]) {
  return new Set(members.map((member) => {
    const id = idOf(member.id);
    if (!id) throw new Error("شناسهٔ یکی از اعضای نقش معتبر نیست");
    return id;
  }));
}

// Search normalization must never be used to match security principals.
export function roleEmployees(employees: ApiEmployee[], users: ApiUser[], members: RoleUserBrief[]) {
  const byName = new Map<string, number | null>();
  const admins = new Set<number>();
  for (const user of [...users, ...members]) {
    const id = idOf(user.id);
    if (!id) continue;
    if ("type" in user && Number(user.type) === 1) admins.add(id);
    const name = user.username;
    if (!name) continue;
    byName.set(name, byName.has(name) && byName.get(name) !== id ? null : id);
  }

  const seen = new Set<number>();
  const rows: RoleEmployee[] = [];
  for (const employee of employees) {
    if (Number(employee.type) === 1) continue;
    const username = employee.username || "";
    const direct = idOf(employee.user_id) ?? idOf(employee.user);
    const matched = byName.get(username);
    // Never substitute an employee PK for an account PK or guess on conflicts.
    const userId = direct && matched !== undefined && matched !== direct ? null : direct ?? matched ?? null;
    if (userId && (admins.has(userId) || seen.has(userId))) continue;
    if (userId) seen.add(userId);
    rows.push({ employeeId: employee.id, userId, username, name: employee.full_name?.trim() || username || 'بدون نام' });
  }
  return rows;
}
