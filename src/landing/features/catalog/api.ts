import "server-only";

import { apiGet } from "@/lib/api/client";
import type {
  PaginatedResponse,
  ProductResponseDto,
} from "@/lib/api/types";
import { categoryProductsEndpoint, relatedOtherEndpoint } from "./endpoints";
import { isPaginated, isProduct } from "./response-data";

import { readPublicCategories, type CategoryPageReader } from "./public-categories";

const readServerCategoryPage: CategoryPageReader = async (path, query, validate) => {
  const search = new URLSearchParams({ page: String(query.page), limit: String(query.limit) });
  const response = await apiGet(`${path}?${search}`, validate, { tags: ["catalog-categories"] });
  return response.data;
};

export async function fetchCategories() {
  return readPublicCategories(readServerCategoryPage);
}

export async function fetchCategoryProducts(
  categorySlug: string,
  filters: { page?: number; limit?: number; search?: string } = {},
) {
  const response = await apiGet(
    categoryProductsEndpoint(categorySlug, filters),
    (value): value is PaginatedResponse<ProductResponseDto> => isPaginated(value, isProduct),
    { tags: ["catalog-products", `catalog-category-products-${categorySlug}`] },
  );
  return response.data;
}

export async function fetchRelatedOtherCategoryProducts(categorySlug: string) {
  const response = await apiGet(
    relatedOtherEndpoint(categorySlug),
    (value): value is PaginatedResponse<ProductResponseDto> => isPaginated(value, isProduct),
    { tags: ["catalog-products", `catalog-related-other-${categorySlug}`] },
  );
  return response.data;
}

export async function fetchProduct(categorySlug: string, productSlug: string) {
  const response = await apiGet(
    `/api/v1/public/products/${encodeURIComponent(categorySlug)}/${encodeURIComponent(productSlug)}`,
    isProduct,
    { tags: ["catalog-products", `catalog-product-${productSlug}`] },
  );
  return response.data;
}

export async function fetchRelatedProducts(
  categorySlug: string,
  productSlug: string,
) {
  const response = await apiGet(
    `/api/v1/public/products/${encodeURIComponent(categorySlug)}/${encodeURIComponent(productSlug)}/related?limit=4`,
    (value): value is PaginatedResponse<ProductResponseDto> =>
      isPaginated(value, isProduct),
    { tags: ["catalog-products", `catalog-related-${productSlug}`] },
  );
  return response.data.items;
}
