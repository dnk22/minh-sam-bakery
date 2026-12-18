import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";

import { isCmsUser, isDeletedUser, isUserList } from "../lib/user-data";
import type { CmsUser, CreateUserInput, UpdateUserInput, UserList, UserListParams } from "../types";

export async function getUsers(params: UserListParams, signal?: AbortSignal): Promise<UserList> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/users", query: params, cache: "no-store", signal, validate: isUserList })).data;
}
export async function getUser(id: string, signal?: AbortSignal): Promise<CmsUser> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/users/${encodeURIComponent(id)}`, cache: "no-store", signal, validate: isCmsUser })).data;
}
export async function createUser(input: CreateUserInput): Promise<CmsUser> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/users", method: "POST", body: input, cache: "no-store", validate: isCmsUser })).data;
}
export async function updateUser(id: string, input: UpdateUserInput): Promise<CmsUser> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/users/${encodeURIComponent(id)}`, method: "PATCH", body: input, cache: "no-store", validate: isCmsUser })).data;
}
export async function assignUserRole(id: string, roleId: string): Promise<CmsUser> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/users/${encodeURIComponent(id)}/role`, method: "PATCH", body: { roleId }, cache: "no-store", validate: isCmsUser })).data;
}
export async function changeUserLock(id: string, action: "lock" | "unlock"): Promise<CmsUser> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/users/${encodeURIComponent(id)}/${action}`, method: "PATCH", cache: "no-store", validate: isCmsUser })).data;
}
export async function deleteUser(id: string): Promise<{ id: string }> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/users/${encodeURIComponent(id)}`, method: "DELETE", cache: "no-store", validate: isDeletedUser })).data;
}

export const lockUser = (id: string) => changeUserLock(id, "lock");
export const unlockUser = (id: string) => changeUserLock(id, "unlock");
