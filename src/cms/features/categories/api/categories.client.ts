import { cmsBrowserApi } from "@/cms/lib/api/static-runtime";

import { isCategory, isCategoryList, isDeletedCategory } from "../lib/category-data";
import type { Category, CategoryList, CategoryListParams, CategoryWriteInput } from "../types";

export async function getCategories(params: CategoryListParams, signal?: AbortSignal): Promise<CategoryList> {
  return (await cmsBrowserApi.authenticated({
    path: "/api/v1/categories",
    query: params,
    cache: "no-store",
    signal,
    validate: isCategoryList,
  })).data;
}

export async function getCategory(id: string, signal?: AbortSignal): Promise<Category> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/categories/${encodeURIComponent(id)}`, cache: "no-store", signal, validate: isCategory })).data;
}

export async function createCategory(input: CategoryWriteInput): Promise<Category> {
  return (await cmsBrowserApi.authenticated({ path: "/api/v1/categories", method: "POST", body: input, cache: "no-store", validate: isCategory })).data;
}

export async function updateCategory(id: string, input: Partial<CategoryWriteInput>): Promise<Category> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/categories/${encodeURIComponent(id)}`, method: "PATCH", body: input, cache: "no-store", validate: isCategory })).data;
}

export async function deleteCategory(id: string): Promise<{ id: string }> {
  return (await cmsBrowserApi.authenticated({ path: `/api/v1/categories/${encodeURIComponent(id)}`, method: "DELETE", cache: "no-store", validate: isDeletedCategory })).data;
}
