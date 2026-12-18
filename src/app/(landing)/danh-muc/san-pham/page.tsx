"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { MissingContent, RuntimeContent } from "@/landing/components/runtime/content-runtime";
import { CatalogLoading } from "@/landing/features/catalog/catalog-loading";
import { getCatalogProduct, getRelatedCatalogProducts } from "@/landing/features/catalog/repository";
import { adaptApiProductDetail } from "@/landing/features/product/api-adapter";
import { FixedPriceProductPage } from "@/landing/features/product/components/fixed-price-product-page";
import { ApiClientError } from "@/lib/api/client";
import { parseStaticContentRoute } from "@/shared/routing/static-content-routes";

async function readProduct(category: string, slug: string, signal: AbortSignal) {
  try {
    const dto = await getCatalogProduct(category, slug, signal);
    if (dto.categorySlug !== category || dto.slug !== slug) throw new Error("Mismatched product");
    return adaptApiProductDetail(dto, await getRelatedCatalogProducts(dto, signal).catch(() => []));
  } catch (error) {
    if (error instanceof ApiClientError && error.status === 404) return null;
    throw error;
  }
}

function ProductContent() {
  const resource = parseStaticContentRoute("product", useSearchParams());
  if (!resource?.category) return <MissingContent />;
  const { id, category } = resource;
  return <RuntimeContent resource={["landing", "product", category, id]} load={signal => readProduct(category, id, signal)}
    loading={<CatalogLoading />} unavailable="Chưa thể tải sản phẩm">
    {product => product ? <FixedPriceProductPage product={product} /> : <MissingContent />}
  </RuntimeContent>;
}

export default function ProductRoute() {
  return <Suspense fallback={<CatalogLoading />}><ProductContent /></Suspense>;
}
