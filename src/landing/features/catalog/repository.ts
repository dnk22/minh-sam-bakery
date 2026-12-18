import type { ProductResponseDto } from "@/lib/api/types";

import { adaptCategory, adaptProduct } from "./adapters";
import {
  fetchCategories,
  fetchCategoryProducts,
  fetchProduct,
  fetchRelatedProducts,
  fetchRelatedOtherCategoryProducts,
} from "./api";
import { categoryProductsRequest, type CatalogQuery } from "./query";
import { normalizeCrossCategoryProducts } from "./cross-category";
import type { CatalogCategory, CatalogProduct } from "./types";

export const getCatalogCategories = async (signal?: AbortSignal) => {
  return (await fetchCategories(signal))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.slug.localeCompare(b.slug, "vi"))
    .map(adaptCategory);
};

export async function getCatalogCategory(slug: string, knownCategories?: CatalogCategory[]) {
  const categories = knownCategories ?? await getCatalogCategories();
  return findCategory(categories, slug);
}

export async function getCatalogPage(categorySlug: string, query: CatalogQuery, signal?: AbortSignal) {
  const response = await fetchCategoryProducts(categorySlug, categoryProductsRequest(query), signal);
  return {
    search: query.q || null,
    products: response.items.map(adaptProduct),
    pagination: response.pagination,
  };
}

export const getCatalogProduct = (categorySlug: string, productSlug: string, signal?: AbortSignal) =>
  fetchProduct(categorySlug, productSlug, signal);

export async function getCrossCategoryProducts(categorySlug: string, signal?: AbortSignal) {
  const response = await fetchRelatedOtherCategoryProducts(categorySlug, signal);
  return normalizeCrossCategoryProducts(
    response.items.map(adaptProduct),
    categorySlug,
  );
}

export async function getRelatedCatalogProducts(dto: ProductResponseDto, signal?: AbortSignal) {
  return (await fetchRelatedProducts(dto.categorySlug, dto.slug, signal)).map(
    adaptProduct,
  );
}

export function findCategory(categories: CatalogCategory[], slug: string) {
  return categories.find((category) => category.slug === slug);
}

export function findProduct(products: CatalogProduct[], slug: string) {
  return products.find((product) => product.slug === slug);
}
