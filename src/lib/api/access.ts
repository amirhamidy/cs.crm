import axiosInstance from "@/lib/axiosInstance";
import { cached, dedupe } from "./_core";

const BASE = "/access/api/v1";
const KEY = "access:";
const TTL = 5 * 60_000;

const URLS = {
  me: `${BASE}/me/permissions/`,
  catalog: `${BASE}/permissions/catalog/`,
  employeePermissions: (id: number) => `${BASE}/employees/${id}/permissions/`,
} as const;

export interface PermissionAction {
  action: string;
  code: string;
  name: string;
}

export interface PermissionResource {
  resource: string;
  label: string;
  actions: PermissionAction[];
}

export interface PermissionGroup {
  group: string;
  resources: PermissionResource[];
}

export interface CatalogResponse {
  groups: PermissionGroup[];
}

export interface MyPermissionsResponse {
  is_admin: boolean;
  enforced: boolean;
  permissions: string[];
}

export interface EmployeePermissionItem {
  code: string;
  resource: string;
  action: string;
  name: string;
  description: string;
  is_active: boolean;
}

const me = async (): Promise<MyPermissionsResponse> => {
  return dedupe(`${KEY}me`, async () => {
    const { data } = await axiosInstance.get<MyPermissionsResponse>(URLS.me);
    return data;
  });
};

const catalog = async (): Promise<CatalogResponse> => {
  return cached(
    `${KEY}catalog`,
    async () => {
      const { data } = await axiosInstance.get<CatalogResponse>(URLS.catalog);
      return data;
    },
    TTL,
  );
};

const employeeCodes = async (employeeId: number): Promise<string[]> => {
  const { data } = await axiosInstance.get<EmployeePermissionItem[]>(
    URLS.employeePermissions(employeeId),
  );
  return data.filter((p) => p.is_active).map((p) => p.code);
};

const setEmployeeCodes = async (
  employeeId: number,
  codes: string[],
): Promise<void> => {
  await axiosInstance.put(URLS.employeePermissions(employeeId), {
    permissions: codes,
  });
};

export const accessApi = {
  me,
  catalog,
  employeeCodes,
  setEmployeeCodes,
};
