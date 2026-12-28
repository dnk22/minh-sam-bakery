"use client";

import { useQuery } from "@tanstack/react-query";
import { AboutPage } from "@/landing/features/about/components/about-page";
import { getPublicLandingBanners } from "@/landing/features/banners/public-banners.client";

export function AboutRuntime() {
  const banners = useQuery({ queryKey: ["landing", "banners", "about_hero"], queryFn: ({ signal }) => getPublicLandingBanners("about_hero", signal), refetchInterval: 60_000 });
  return <AboutPage heroBanners={banners.data ?? []} />;
}
