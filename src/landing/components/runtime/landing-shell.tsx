"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { publicApi } from "@/lib/api/browser-public";
import { FloatingContact } from "@/landing/components/floating-contact/floating-contact";
import { LandingFooter } from "@/landing/components/layout/landing-footer";
import { LandingHeader } from "@/landing/components/layout/landing-header";
import { LandingPageLoading } from "@/landing/components/loading/landing-page-loading";
import { LandingNotifications } from "@/landing/components/notifications/landing-notifications";
import { CartHydration } from "@/landing/features/cart/components/cart-hydration";
import { getCatalogCategories } from "@/landing/features/catalog/repository";
import { LandingThemeRoot } from "@/landing/features/theme/landing-theme";
import { isPublicThemeData, resolveLandingThemeData } from "@/landing/features/theme/theme-data";

const classic = resolveLandingThemeData(null).theme;

export function LandingShell({ children }: { children: ReactNode }) {
  const query = useQueryClient();
  useEffect(() => {
    if (!("BroadcastChannel" in globalThis)) return;
    const updates = new BroadcastChannel("minhsam-landing-theme");
    updates.onmessage = event => {
      if (event.data === "changed") void query.invalidateQueries({ queryKey: ["landing", "active-theme"] });
    };
    return () => updates.close();
  }, [query]);
  const categories = useQuery({
    queryKey: ["landing", "categories"], queryFn: ({ signal }) => getCatalogCategories(signal),
    staleTime: 60_000,
  });
  const active = useQuery({
    queryKey: ["landing", "active-theme"],
    queryFn: async ({ signal }) => resolveLandingThemeData((await publicApi({
      path: "/api/v1/public/theme", validate: isPublicThemeData, signal, cache: "no-store", timeoutMs: 5_000,
    })).data).theme,
    refetchInterval: 60_000,
  });
  return (
    <LandingThemeRoot theme={active.data ?? classic}>
      <CartHydration>
        <LandingHeader categories={categories.data ?? []} />
        {children}
        <LandingFooter />
        <FloatingContact />
        <LandingNotifications />
        <LandingPageLoading />
      </CartHydration>
    </LandingThemeRoot>
  );
}
