import { publicApi } from "@/lib/api/browser-public";
import type { PublicFilterRequest } from "./query";
import { isPublicFilterResponse } from "./response";

export async function fetchGlobalSearchResults(filters: PublicFilterRequest, signal?: AbortSignal) {
  const response = await publicApi({
    path: "/api/v1/public/filter",
    method: "POST",
    body: filters,
    validate: isPublicFilterResponse,
    signal,
    cache: "no-store",
  });
  return response.data;
}
