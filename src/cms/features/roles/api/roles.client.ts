import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";

import { isDeletedRole, isPermissionCatalog, isRole, isRoleDetail, isRoleList, isRolePermissions } from "../lib/role-data";
import type { CreateRoleInput, Permission, Role, RoleDetail, RoleList, RoleListParams, RolePermissions, UpdateRoleInput } from "../types";

export async function getRoles(params: RoleListParams, signal?: AbortSignal): Promise<RoleList> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/roles", query: params, cache: "no-store", signal, validate: isRoleList })).data;
}

export async function getRole(id: string, signal?: AbortSignal): Promise<RoleDetail> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/roles/${encodeURIComponent(id)}`, cache: "no-store", signal, validate: isRoleDetail })).data;
}

export async function getRolePermissions(id: string, signal?: AbortSignal): Promise<RolePermissions> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/roles/${encodeURIComponent(id)}/permissions`, cache: "no-store", signal, validate: isRolePermissions })).data;
}

export async function getPermissions(signal?: AbortSignal): Promise<Permission[]> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/permissions", cache: "no-store", signal, validate: isPermissionCatalog })).data;
}

export async function createRole(input: CreateRoleInput): Promise<RoleDetail> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/roles", method: "POST", body: input, cache: "no-store", validate: isRoleDetail })).data;
}

export async function updateRole(id: string, input: UpdateRoleInput): Promise<Role> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/roles/${encodeURIComponent(id)}`, method: "PATCH", body: input, cache: "no-store", validate: isRole })).data;
}

export async function replaceRolePermissions(id: string, permissionIds: string[]): Promise<RolePermissions> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/roles/${encodeURIComponent(id)}/permissions`, method: "PATCH", body: { permissionIds }, cache: "no-store", validate: isRolePermissions })).data;
}

export async function deleteRole(id: string): Promise<{ id: string }> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/roles/${encodeURIComponent(id)}`, method: "DELETE", cache: "no-store", validate: isDeletedRole })).data;
}
