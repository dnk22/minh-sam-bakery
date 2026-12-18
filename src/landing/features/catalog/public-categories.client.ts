import type { createBrowserApi } from "../../../lib/api/browser-client.ts";
import { readPublicCategories } from "./public-categories.ts";

type PublicClient = Pick<ReturnType<typeof createBrowserApi>, "publicRequest">;

export function fetchBrowserCategories(api: PublicClient, signal?: AbortSignal) {
  return readPublicCategories(async (path, query, validate, signal) => {
    const response = await api.publicRequest({ path, query, validate, signal });
    return response.data;
  }, signal);
}
