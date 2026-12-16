export type PermAction = "view" | "create" | "edit" | "delete";

export const PERM_ACTIONS: PermAction[] = ["view", "create", "edit", "delete"];

export const ACTION_LABEL: Record<PermAction, string> = {
  view: "مشاهده",
  create: "ایجاد",
  edit: "ویرایش",
  delete: "حذف",
};

export interface RolePermissionRow {
  resource: string;
  resource_label?: string;
  group?: string | null;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface Role {
  id: number;
  name: string;
  description: string;
  permissions: RolePermissionRow[];
  user_count: number;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface RolePayload {
  name: string;
  description?: string;
  /** اگر فرستاده شود کل مجوزهای نقش با آن جایگزین می‌شود. */
  permissions?: Array<
    Pick<RolePermissionRow, "resource" | "can_view" | "can_create" | "can_edit" | "can_delete">
  >;
}

export interface RoleUserBrief {
  id: number;
  username: string;
  full_name: string;
}

export interface RoleBrief {
  id: number;
  name: string;
}

export interface ResourceInfo {
  key: string;
  label: string;
  group: string;
}

export interface ResourcesResponse {
  actions: PermAction[];
  resources: ResourceInfo[];
}

export type ResourcePermissions = Record<PermAction, boolean>;

export interface MyPermissions {
  is_admin: boolean;
  enforced: boolean;
  strict: boolean;
  roles: RoleBrief[];
  permissions: Record<string, ResourcePermissions>;
}
