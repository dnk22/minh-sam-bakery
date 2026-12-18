import { buildSystemConfigListQuery } from "../lib/system-config-data";
import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";

import { isDeletedSystemConfig, isSystemConfig, isSystemConfigList } from "../lib/system-config-data";
import type { CreateSystemConfigInput, SystemConfig, SystemConfigList, SystemConfigListParams, UpdateSystemConfigInput } from "../types";

export async function getSystemConfigs(params: SystemConfigListParams, signal?: AbortSignal): Promise<SystemConfigList> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/system-configs", query: params, cache: "no-store", signal, validate: isSystemConfigList })).data;
}
export async function getSystemConfig(id: string, signal?: AbortSignal): Promise<SystemConfig> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/system-configs/${encodeURIComponent(id)}`, cache: "no-store", signal, validate: isSystemConfig })).data;
}
export async function createSystemConfig(input: CreateSystemConfigInput): Promise<SystemConfig> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/system-configs", method: "POST", body: input, cache: "no-store", validate: isSystemConfig })).data;
}
export async function updateSystemConfig(id: string, input: UpdateSystemConfigInput): Promise<SystemConfig> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/system-configs/${encodeURIComponent(id)}`, method: "PATCH", body: input, cache: "no-store", validate: isSystemConfig })).data;
}
export async function deleteSystemConfig(id: string): Promise<{ id: string }> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/system-configs/${encodeURIComponent(id)}`, method: "DELETE", cache: "no-store", validate: isDeletedSystemConfig })).data;
}

export function systemConfigListPath(params: SystemConfigListParams) {
  return `/system-configs?${buildSystemConfigListQuery(params)}`;
}
