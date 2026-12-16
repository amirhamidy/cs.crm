import axiosInstance from "@/lib/axiosInstance";
import type {
  MyPermissions,
  ResourcesResponse,
  Role,
  RoleBrief,
  RolePayload,
  RoleUserBrief,
} from "@/types/roles";
import { cached, invalidate, listAll } from "./_core";

const BASE = "/access/api/v1";
const KEY = "roles:";

const URLS = {
  resources: `${BASE}/resources/`,
  roles: `${BASE}/roles/`,
  role: (id: number) => `${BASE}/roles/${id}/`,
  roleUsers: (id: number) => `${BASE}/roles/${id}/users/`,
  userRoles: (userId: number) => `${BASE}/users/${userId}/roles/`,
  me: `${BASE}/me/permissions/`,
} as const;

/** مدیریت نقش‌ها (فقط ادمین) + مجوزهای کاربر فعلی. */
export const rolesApi = {
  resources: () =>
    cached(
      `${KEY}resources`,
      async () => (await axiosInstance.get<ResourcesResponse>(URLS.resources)).data,
      10 * 60_000,
    ),

  list: () => listAll<Role>(URLS.roles),

  get: async (id: number) => (await axiosInstance.get<Role>(URLS.role(id))).data,

  create: async (payload: RolePayload) => {
    const { data } = await axiosInstance.post<Role>(URLS.roles, payload);
    invalidate(KEY);
    return data;
  },

  update: async (id: number, payload: Partial<RolePayload>) => {
    const { data } = await axiosInstance.patch<Role>(URLS.role(id), payload);
    invalidate(KEY);
    return data;
  },

  remove: async (id: number) => {
    await axiosInstance.delete(URLS.role(id));
    invalidate(KEY);
  },

  users: async (id: number) =>
    (await axiosInstance.get<{ users: RoleUserBrief[] }>(URLS.roleUsers(id))).data.users,

  setUsers: async (id: number, users: number[]) =>
    (await axiosInstance.put<{ users: RoleUserBrief[] }>(URLS.roleUsers(id), { users })).data.users,

  userRoles: async (userId: number) =>
    (await axiosInstance.get<{ roles: RoleBrief[] }>(URLS.userRoles(userId))).data.roles,

  setUserRoles: async (userId: number, roles: number[]) =>
    (await axiosInstance.put<{ roles: RoleBrief[] }>(URLS.userRoles(userId), { roles })).data.roles,

  me: async () => (await axiosInstance.get<MyPermissions>(URLS.me)).data,

  invalidate: () => invalidate(KEY),
};
