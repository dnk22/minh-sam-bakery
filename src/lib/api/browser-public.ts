import { browserApiBase, createBrowserApi } from "./browser-client.ts";

export const publicApi = createBrowserApi({ recoverSession: async () => null }).publicRequest;

export function browserAssetBase() {
  return browserApiBase() || globalThis.location?.origin;
}
