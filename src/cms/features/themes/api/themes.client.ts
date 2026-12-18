import { CmsApiError } from "@/cms/lib/api/errors";
import { staticSession, cmsBrowserApi } from "@/cms/lib/api/static-runtime";
import { themeCreateSchema, themePatchSchema } from "../schemas/theme.schema";
import { normalizeCmsError } from "@/cms/lib/api/static-runtime";
import { isDeletedTheme, isTheme, isThemeList } from "../lib/theme-data";
import { executeThemeActivation, ThemeActivationError } from "../lib/theme-activation";
import type { CmsTheme, ThemeCreateInput, ThemeList, ThemeListParams, ThemePatchInput } from "../types";

export async function getThemes(params: ThemeListParams, signal?: AbortSignal): Promise<ThemeList> {
  return (await cmsBrowserApi.authenticated({
    path: "/api/v1/themes", query: params, cache: "no-store", signal, validate: isThemeList,
  })).data;
}

export async function getTheme(id: string, signal?: AbortSignal): Promise<CmsTheme> {
  return (await cmsBrowserApi.authenticated({
    path: "/api/v1/themes/" + encodeURIComponent(id), cache: "no-store", signal, validate: isTheme,
  })).data;
}

export async function createTheme(input: ThemeCreateInput): Promise<CmsTheme> {
  return (await cmsBrowserApi.authenticated({
    path: "/api/v1/themes", method: "POST", body: { ...themeCreateSchema.parse(input), isActive: false },
    cache: "no-store", validate: isTheme,
  })).data;
}

export async function updateTheme(id: string, input: ThemePatchInput): Promise<CmsTheme> {
  const data = themePatchSchema.parse(input);
  if ((await getTheme(id)).isActive) throw new CmsApiError("THEME_409", "Theme đang hoạt động. Hãy nhân bản để chỉnh sửa.", { status: 409 });
  return (await cmsBrowserApi.authenticated({
    path: "/api/v1/themes/" + encodeURIComponent(id), method: "PATCH",
    body: data, cache: "no-store", validate: isTheme,
  })).data;
}

export async function deleteTheme(id: string): Promise<{ id: string }> {
  if ((await getTheme(id)).isActive) throw new CmsApiError("THEME_409", "Không thể xóa theme đang hoạt động.", { status: 409 });
  return (await cmsBrowserApi.authenticated({
    path: "/api/v1/themes/" + encodeURIComponent(id), method: "DELETE",
    cache: "no-store", validate: isDeletedTheme,
  })).data;
}

/** A separate mutation: normal theme PATCH must remain draft-only. */
async function activateOnBackend(id: string): Promise<CmsTheme> {
  return (await staticSession.authenticated({
    path: "/api/v1/themes/" + encodeURIComponent(id),
    method: "PATCH", body: { isActive: true },
    cache: "no-store", validate: isTheme,
  })).data;
}

export async function activateTheme({ id, acceptWarnings, syncOnly }: { id: string; acceptWarnings: boolean; syncOnly: boolean }) {
  try {
    return await executeThemeActivation(id, acceptWarnings, {
      read: () => getTheme(id),
      activate: () => activateOnBackend(id),
      synchronize: () => {
        if (!("BroadcastChannel" in globalThis)) return;
        const channel = new BroadcastChannel("minhsam-landing-theme");
        channel.postMessage("changed");
        channel.close();
      },
      reportSyncFailure: () => {},
    }, syncOnly);
  } catch (error) {
    if (error instanceof ThemeActivationError) throw new CmsApiError("THEME_" + error.status, error.message, { status: error.status });
    throw normalizeCmsError(error);
  }
}
