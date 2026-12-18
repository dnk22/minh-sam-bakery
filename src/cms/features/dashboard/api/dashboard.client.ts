import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";
import { isDashboardReport } from "../lib/dashboard-schema";
import type { DashboardParams } from "../types";

export async function getDashboard(params: DashboardParams, signal?: AbortSignal) {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/reports/dashboard", query: params, cache: "no-store", signal, validate: isDashboardReport })).data;
}
