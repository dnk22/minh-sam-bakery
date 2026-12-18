"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import HomePage from "@/app/(landing)/page";
import { useStaticCmsSession } from "@/cms/features/auth/components/static-auth-runtime";
import { getTheme } from "@/cms/features/themes/api/themes.client";
import { LandingFooter } from "@/landing/components/layout/landing-footer";
import { LandingHeader } from "@/landing/components/layout/landing-header";
import { LandingQueries, MissingContent, RuntimeContent } from "@/landing/components/runtime/content-runtime";
import { CartHydration } from "@/landing/features/cart/components/cart-hydration";
import { getCatalogCategories } from "@/landing/features/catalog/repository";
import { LandingThemeRoot } from "@/landing/features/theme/landing-theme";
import { parseStaticContentRoute } from "@/shared/routing/static-content-routes";
import { parseThemeConfig } from "@/theme/contracts/theme-config.schema";
import { resolveTheme } from "@/theme/runtime/resolve-theme";
import { CmsApiError } from "@/cms/lib/api/errors";
import { syncStaticSession, staticSession } from "@/cms/lib/api/static-runtime";
import type { CmsTheme } from "@/cms/features/themes/types";

async function readTheme(id: string, signal: AbortSignal) {
  try {
    const theme = await getTheme(id, signal);
    if (theme.id !== id) throw new Error("Mismatched theme");
    return theme;
  } catch (error) {
    if (error instanceof CmsApiError && [403,404].includes(error.status ?? 0)) return null;
    throw error;
  }
}

function Preview({ theme }: { theme: CmsTheme }) {
  const categories = useQuery({ queryKey: ["landing", "categories"], queryFn: ({ signal }) => getCatalogCategories(signal), staleTime: 60_000 });
  const parsed = parseThemeConfig(theme.config);
  if (!parsed.success) return <MissingContent />;
  return <LandingThemeRoot theme={resolveTheme(parsed.data)}>
    <CartHydration><LandingHeader categories={categories.data ?? []} /><HomePage /><LandingFooter /></CartHydration>
    <aside aria-label="Chế độ xem trước theme" className="fixed bottom-4 right-4 z-[100] flex max-w-[calc(100vw-2rem)] items-center gap-3 rounded-lg bg-primary p-3 text-on-primary shadow-xl">
      <span className="text-sm font-semibold">Preview: {theme.name}</span>
      <a href="/cms/themes/" className="rounded border border-on-primary/40 px-3 py-1 text-sm hover:bg-on-primary/10">Về CMS</a>
    </aside>
  </LandingThemeRoot>;
}

export function ThemePreviewRuntime() {
  const session = useStaticCmsSession();
  const resource = parseStaticContentRoute("themePreview", useSearchParams());
  useEffect(() => {
    window.addEventListener("storage", syncStaticSession);
    void staticSession.start();
    return () => window.removeEventListener("storage", syncStaticSession);
  }, []);
  if (!resource) return <MissingContent />;
  if (session.status === "loading") return <p role="status">Đang xác minh phiên đăng nhập…</p>;
  if (session.status !== "authenticated") return <MissingContent />;
  return <LandingQueries key={session.user.id}>
    <RuntimeContent resource={["preview", resource.id]} load={signal => readTheme(resource.id, signal)}
      loading={<p role="status">Đang tải bản xem trước…</p>} unavailable="Chưa thể tải bản xem trước">
      {theme => theme ? <Preview theme={theme} /> : <MissingContent />}
    </RuntimeContent>
  </LandingQueries>;
}
