"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MissingContent, RuntimeContent, RuntimeRedirect, rawSearchParams } from "@/landing/components/runtime/content-runtime";
import { CatalogLoading } from "@/landing/features/catalog/catalog-loading";
import { catalogQueryToSearchParams, isCatalogQueryCanonical, parseCatalogQuery, type CatalogQuery } from "@/landing/features/catalog/query";
import { catalogRedirectPage } from "@/landing/features/catalog/page-policy";
import { getCatalogCategories, getCatalogCategory, getCatalogPage, getCrossCategoryProducts } from "@/landing/features/catalog/repository";
import { CategoryStorefrontPage } from "@/landing/features/catalog/storefront-page";
import { routes } from "@/landing/lib/routes";
import { parseStaticContentRoute } from "@/shared/routing/static-content-routes";

async function readCategory(slug: string, query: CatalogQuery, signal: AbortSignal) {
  const category = await getCatalogCategory(slug, await getCatalogCategories(signal));
  if (!category) return null;
  const [page, related] = await Promise.all([
    getCatalogPage(slug, query, signal),
    getCrossCategoryProducts(slug, signal).catch(() => []),
  ]);
  return { category, page, related };
}

function CategoryContent() {
  const params = useSearchParams();
  const resource = parseStaticContentRoute("category", params);
  if (!resource) return <MissingContent />;
  const slug = resource.id;
  const raw = rawSearchParams(params);
  delete raw.slug;
  const query = parseCatalogQuery(raw);
  if (!isCatalogQueryCanonical(raw, query)) return <RuntimeRedirect href={routes.category(slug, catalogQueryToSearchParams(query))} />;
  return <RuntimeContent resource={["landing", "category", slug, query]} load={signal => readCategory(slug, query, signal)}
    loading={<CatalogLoading />} unavailable="Chưa thể tải danh mục">
    {(result, retry) => {
      if (!result) return <MissingContent />;
      const target = catalogRedirectPage(query.page, result.page.pagination);
      if (target !== null) return <RuntimeRedirect href={routes.category(slug, catalogQueryToSearchParams({ ...query, page: target }))} />;
      return <CategoryStorefrontPage category={result.category} crossCategoryProducts={result.related} page={result.page} query={query} onRetry={retry} />;
    }}
  </RuntimeContent>;
}

export default function CategoryRoute() {
  return <Suspense fallback={<CatalogLoading />}><CategoryContent /></Suspense>;
}
