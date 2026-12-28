"use client";

import { useQuery } from "@tanstack/react-query";
import { CraftsmanshipSection } from "@/landing/components/sections/craftsmanship-section";
import { FinalCtaSection } from "@/landing/components/sections/final-cta-section";
import { GiftingSection } from "@/landing/components/sections/gifting-section";
import { HeroSection } from "@/landing/components/sections/hero-section";
import { selectHomeCategories } from "@/landing/components/sections/product-categories/category-showcase-policy";
import { ProductCategoriesSection } from "@/landing/components/sections/product-categories/product-categories-section";
import { TrainingTransferSection } from "@/landing/components/sections/training-transfer-section";
import { getCatalogCategories } from "@/landing/features/catalog/repository";
import { getPublicLandingBanners } from "@/landing/features/banners/public-banners.client";

export default function HomePage() {
  const categories = useQuery({ queryKey: ["landing", "categories"], queryFn: ({ signal }) => getCatalogCategories(signal), staleTime: 60_000 });
  const hero = useQuery({ queryKey: ["landing", "banners", "home_hero"], queryFn: ({ signal }) => getPublicLandingBanners("home_hero", signal), refetchInterval: 60_000 });
  const gifting = useQuery({ queryKey: ["landing", "banners", "home_gifting"], queryFn: ({ signal }) => getPublicLandingBanners("home_gifting", signal), refetchInterval: 60_000 });
  return (
    <main className="min-h-[calc(100vh-var(--landing-header-height))] w-full bg-surface pt-[var(--landing-header-height)]">
      <div className="flex flex-col w-full">
        <HeroSection banners={hero.data ?? []} />
        <ProductCategoriesSection
          categories={selectHomeCategories(categories.data ?? [])}
          loadFailed={categories.isError}
        />
        <GiftingSection banners={gifting.data ?? []} />
        <CraftsmanshipSection />
        <TrainingTransferSection />
        <FinalCtaSection />
      </div>
    </main>
  );
}
