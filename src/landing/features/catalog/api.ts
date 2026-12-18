import { apiGet } from "@/lib/api/client";
import type {
  PaginatedResponse,
  ProductResponseDto,
} from "@/lib/api/types";
import { categoryProductsEndpoint, relatedOtherEndpoint } from "./endpoints";
import { isPaginated, isProduct } from "./response-data";

import { readPublicCategories, type CategoryPageReader } from "./public-categories";

const readBrowserCategoryPage = (signal?: AbortSignal): CategoryPageReader => async (path, query, validate) => {
  const search = new URLSearchParams({ page: String(query.page), limit: String(query.limit) });
  const response = await apiGet(`${path}?${search}`, validate, signal);
  return response.data;
};

export async function fetchCategories(signal?: AbortSignal) {
  return readPublicCategories(readBrowserCategoryPage(signal));
}

export async function fetchCategoryProducts(
  categorySlug: string,
  filters: { page?: number; limit?: number; search?: string } = {},
  signal?: AbortSignal,
) {
  const response = await apiGet(
    categoryProductsEndpoint(categorySlug, filters),
    (value): value is PaginatedResponse<ProductResponseDto> => isPaginated(value, isProduct),
    signal,
  );
  return response.data;
}

export async function fetchRelatedOtherCategoryProducts(categorySlug: string, signal?: AbortSignal) {
  const response = await apiGet(
    relatedOtherEndpoint(categorySlug),
    (value): value is PaginatedResponse<ProductResponseDto> => isPaginated(value, isProduct),
    signal,
  );
  return response.data;
}

export async function fetchProduct(categorySlug: string, productSlug: string, signal?: AbortSignal) {
  const response = await apiGet(
    `/api/v1/public/products/${encodeURIComponent(categorySlug)}/${encodeURIComponent(productSlug)}`,
    isProduct,
    signal,
  );
  return response.data;
}

export async function fetchRelatedProducts(
  categorySlug: string,
  productSlug: string,
  signal?: AbortSignal,
) {
  const response = await apiGet(
    `/api/v1/public/products/${encodeURIComponent(categorySlug)}/${encodeURIComponent(productSlug)}/related?limit=4`,
    (value): value is PaginatedResponse<ProductResponseDto> =>
      isPaginated(value, isProduct),
    signal,
  );
  return response.data.items;
}
